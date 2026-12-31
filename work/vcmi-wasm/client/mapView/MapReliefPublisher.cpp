#include "StdInc.h"
#include "MapReliefPublisher.h"

#include "MapRenderer.h"
#include "MapRendererContext.h"
#include "MapViewModel.h"
#include "mapHandler.h"

#include "../GameInstance.h"
#include "../MobileBridge.h"
#include "../render/Canvas.h"
#include "../render/IImage.h"

#include "../../lib/TerrainHandler.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/mapObjects/ObjectTemplate.h"
#include "../../lib/mapping/CMap.h"
#include "../../lib/mapping/TerrainTile.h"
#include "../../lib/pathfinder/CGPathNode.h"

#include <SDL_surface.h>
#include <SDL_timer.h>

#ifdef __EMSCRIPTEN__
#	include <emscripten.h>
#endif

namespace
{

constexpr uint32_t publishInterval = 15;
constexpr size_t chunksAtOnce = 6;
constexpr size_t mostSpritePixels = 12 * 1024 * 1024;
constexpr int packetVersion = 1;
constexpr uint32_t opaque = 0xff000000;
constexpr uint32_t colorMask = 0x00ffffff;
constexpr int hiddenOwner = -1;

enum ObjectKind : int32_t
{
	FLAT = 1,
	HERO = 2,
	ACTIVE = 4,
	PATH = 8,
	CREATURE = 16
};

enum TileKind : uint8_t
{
	SEEN = 1,
	WATER = 2,
	RIVER = 4,
	LAVA = 8,
	OUT_OF_RANGE = 16,
	EXCHANGE = 32
};

std::atomic<int> wantedGeneration{0};
std::atomic<bool> isWanted{false};
std::atomic<bool> isPending{false};
std::atomic<bool> isCopying{false};
std::vector<uint8_t> packet;

int positiveModulo(int value, int size)
{
	return ((value % size) + size) % size;
}

int floorDivide(int value, int size)
{
	return (value - positiveModulo(value, size)) / size;
}

uint32_t channelOf(uint32_t pixel, int shift)
{
	return (pixel >> shift) & 0xff;
}

uint32_t uncoveredPixel(uint32_t onBlack, uint32_t onWhite)
{
	const auto alpha = 255 - std::min(255u, channelOf(onWhite, 8) - std::min(channelOf(onWhite, 8), channelOf(onBlack, 8)));
	if(alpha == 0 || (alpha < 255 && (onBlack & colorMask) == 0))
		return 0;
	uint32_t pixel = alpha << 24;
	for(const int shift : {0, 8, 16})
		pixel |= std::min(255u, channelOf(onBlack, shift) * 255 / alpha) << shift;
	return pixel;
}

void uncover(const SDL_Surface & onBlack, const SDL_Surface & onWhite)
{
	for(int y = 0; y < onBlack.h; ++y)
	{
		auto * row = reinterpret_cast<uint32_t *>(static_cast<uint8_t *>(onBlack.pixels) + static_cast<ptrdiff_t>(y) * onBlack.pitch);
		const auto * light = reinterpret_cast<const uint32_t *>(static_cast<const uint8_t *>(onWhite.pixels) + static_cast<ptrdiff_t>(y) * onWhite.pitch);
		std::transform(row, row + onBlack.w, light, row, uncoveredPixel);
	}
}

Rect paintedArea(const SDL_Surface & surface)
{
	Point first(surface.w, surface.h);
	Point last(-1, -1);
	for(int y = 0; y < surface.h; ++y)
	{
		const auto * row = reinterpret_cast<const uint32_t *>(static_cast<const uint8_t *>(surface.pixels) + static_cast<ptrdiff_t>(y) * surface.pitch);
		for(int x = 0; x < surface.w; ++x)
		{
			if((row[x] & opaque) == 0)
				continue;
			first = Point(std::min(first.x, x), std::min(first.y, y));
			last = Point(std::max(last.x, x), std::max(last.y, y));
		}
	}
	return last.x < 0 ? Rect(0, 0, 0, 0) : Rect(first, last - first + Point(1, 1));
}

void appendPixels(std::vector<uint8_t> & pixels, const SDL_Surface & surface, const Rect & area)
{
	for(int y = area.top(); y < area.bottom(); ++y)
	{
		const auto * row = reinterpret_cast<const uint32_t *>(static_cast<const uint8_t *>(surface.pixels) + static_cast<ptrdiff_t>(y) * surface.pitch);
		for(int x = area.left(); x < area.right(); ++x)
		{
			const auto pixel = row[x];
			pixels.push_back(static_cast<uint8_t>(pixel >> 16));
			pixels.push_back(static_cast<uint8_t>(pixel >> 8));
			pixels.push_back(static_cast<uint8_t>(pixel));
			pixels.push_back(static_cast<uint8_t>(pixel >> 24));
		}
	}
}

void appendBytes(const std::vector<int32_t> & values)
{
	const auto * bytes = reinterpret_cast<const uint8_t *>(values.data());
	packet.insert(packet.end(), bytes, bytes + values.size() * sizeof(int32_t));
}

int ownerOf(const CGObjectInstance & object)
{
	return object.ID == Obj::HERO ? hiddenOwner : object.getOwner().getNum();
}

int32_t kindOf(const MapRendererAdventureContext & context, const CGObjectInstance & object)
{
	int32_t kind = 0;
	if(object.appearance->printPriority > 0)
		kind |= FLAT;
	if(object.ID == Obj::HERO)
		kind |= HERO;
	if(object.ID == Obj::MONSTER)
		kind |= CREATURE;
	if(context.isActiveHero(&object))
		kind |= ACTIVE;
	return kind;
}

bool isSeen(const IMapRendererContext & context, const CGObjectInstance & object)
{
	const auto anchor = object.anchorPos();
	for(int across = 0; across < object.getWidth(); ++across)
	{
		for(int up = 0; up < object.getHeight(); ++up)
		{
			const int3 tile(anchor.x - across, anchor.y - up, anchor.z);
			if(context.isInMap(tile) && object.coveringAt(tile) && context.isVisible(tile))
				return true;
		}
	}
	return false;
}

bool isWithin(const int3 & tile, const int3 & corner, int size)
{
	const bool isAcross = tile.x >= corner.x && tile.x < corner.x + size;
	const bool isDown = tile.y >= corner.y && tile.y < corner.y + size;
	return tile.z == corner.z && isAcross && isDown;
}

}

void MapReliefPublisher::SurfaceDeleter::operator()(SDL_Surface * surface) const
{
	SDL_FreeSurface(surface);
}

void MapReliefPublisher::forgetSprites()
{
	sprites.clear();
	spritePixels = 0;
}

void MapReliefPublisher::restart(int generation, int level)
{
	if(generation != shownGeneration)
		forgetSprites();
	shownGeneration = generation;
	shownLevel = level;
	sentChunks.fill({});
	previousList.clear();
	previousTiles.clear();
}

int3 MapReliefPublisher::firstTile(const Point & center, int level) const
{
	constexpr int chunkPixels = chunkTiles * tilePixels;
	constexpr int half = chunksAcross / 2;
	const auto column = floorDivide(center.x + chunkPixels / 2, chunkPixels) - half;
	const auto row = floorDivide(center.y + chunkPixels / 2, chunkPixels) - half;
	return {column * chunkTiles, row * chunkTiles, level};
}

uint64_t MapReliefPublisher::seenTiles(const IMapRendererContext & context, const int3 & corner) const
{
	uint64_t seen = 0;
	for(int index = 0; index < chunkTiles * chunkTiles; ++index)
	{
		const auto tile = corner + int3(index % chunkTiles, index / chunkTiles, 0);
		if(context.isInMap(tile) && context.isVisible(tile))
			seen |= uint64_t(1) << index;
	}
	return seen;
}

void MapReliefPublisher::addChunks(MapRenderer & renderer, IMapRendererContext & context, const int3 & corner, const Point & center)
{
	std::vector<std::pair<int, int3>> missing;
	for(int index = 0; index < chunksAcross * chunksAcross; ++index)
	{
		const auto place = corner + int3((index % chunksAcross) * chunkTiles, (index / chunksAcross) * chunkTiles, 0);
		const auto column = floorDivide(place.x, chunkTiles);
		const auto row = floorDivide(place.y, chunkTiles);
		const auto & sent = sentChunks[positiveModulo(row, chunksAcross) * chunksAcross + positiveModulo(column, chunksAcross)];
		if(sent.column == column && sent.row == row && sent.seen == seenTiles(context, place))
			continue;
		const Point middle((place.x + chunkTiles / 2) * tilePixels, (place.y + chunkTiles / 2) * tilePixels);
		const auto away = middle - center;
		missing.emplace_back(away.x * away.x + away.y * away.y, place);
	}
	const auto nearest = [](const auto & left, const auto & right)
	{
		return left.first < right.first;
	};
	std::sort(missing.begin(), missing.end(), nearest);
	missing.resize(std::min(missing.size(), chunksAtOnce));
	for(const auto & [distance, place] : missing)
		addChunk(renderer, context, place);
}

void MapReliefPublisher::addChunk(MapRenderer & renderer, IMapRendererContext & context, const int3 & corner)
{
	constexpr int size = chunkTiles * tilePixels;
	const SurfacePtr surface(SDL_CreateRGBSurfaceWithFormat(0, size, size, 32, SDL_PIXELFORMAT_ARGB8888));
	if(!surface)
		return;
	SDL_FillRect(surface.get(), nullptr, opaque);
	const auto seen = seenTiles(context, corner);
	{
		auto canvas = Canvas::createFromSurface(surface.get(), CanvasScalingPolicy::IGNORE);
		for(int index = 0; index < chunkTiles * chunkTiles; ++index)
		{
			if((seen >> index & 1) == 0)
				continue;
			const int3 place(index % chunkTiles, index / chunkTiles, 0);
			Canvas target(canvas, Rect(place.x * tilePixels, place.y * tilePixels, tilePixels, tilePixels));
			renderer.renderGround(context, target, corner + place);
		}
	}
	const auto column = floorDivide(corner.x, chunkTiles);
	const auto row = floorDivide(corner.y, chunkTiles);
	newChunks.insert(newChunks.end(), {column, row, static_cast<int32_t>(newPixels.size())});
	appendPixels(newPixels, *surface, Rect(0, 0, size, size));
	sentChunks[positiveModulo(row, chunksAcross) * chunksAcross + positiveModulo(column, chunksAcross)] = {column, row, seen};
}

std::vector<uint8_t> MapReliefPublisher::describeTiles(const MapRendererAdventureContext & context, const int3 & corner) const
{
	constexpr int size = chunkTiles * chunksAcross;
	std::vector<uint8_t> tiles(size * size, 0);
	for(int index = 0; index < size * size; ++index)
	{
		const auto place = corner + int3(index % size, index / size, 0);
		if(!context.isInMap(place) || !context.isVisible(place))
			continue;
		const auto & tile = context.getMapTile(place);
		uint8_t kind = SEEN;
		if(tile.isWater())
			kind |= WATER;
		if(tile.hasRiver())
			kind |= RIVER;
		if(tile.getTerrainID() == ETerrainId::LAVA)
			kind |= LAVA;
		if(context.showSpellRange(place))
			kind |= OUT_OF_RANGE;
		tiles[index] = kind;
	}
	for(const auto & marker : mobileExchangeMarkers())
		if(isWithin(marker, corner, size))
			tiles[(marker.y - corner.y) * size + marker.x - corner.x] |= EXCHANGE;
	return tiles;
}

MapReliefPublisher::SurfacePtr MapReliefPublisher::drawOver(const std::shared_ptr<IImage> & image, uint32_t background)
{
	const auto size = image->dimensions();
	SurfacePtr surface(SDL_CreateRGBSurfaceWithFormat(0, std::max(1, size.x), std::max(1, size.y), 32, SDL_PIXELFORMAT_ARGB8888));
	if(!surface)
		return surface;
	SDL_FillRect(surface.get(), nullptr, background);
	auto canvas = Canvas::createFromSurface(surface.get(), CanvasScalingPolicy::IGNORE);
	image->setAlpha(255);
	canvas.draw(image, Point(0, 0));
	return surface;
}

MapReliefSprite MapReliefPublisher::readSprite(const std::shared_ptr<IImage> & image)
{
	MapReliefSprite sprite;
	sprite.id = static_cast<int32_t>(sprites.size());
	sprite.image = image;
	const auto surface = drawOver(image, opaque);
	const auto onWhite = drawOver(image, opaque | colorMask);
	if(!surface || !onWhite)
		return sprite;
	uncover(*surface, *onWhite);
	const auto area = paintedArea(*surface);
	sprite.left = area.x;
	sprite.top = area.y;
	sprite.width = area.w;
	sprite.height = area.h;
	newSprites.insert(newSprites.end(), {sprite.id, area.w, area.h, static_cast<int32_t>(newPixels.size())});
	appendPixels(newPixels, *surface, area);
	spritePixels += static_cast<size_t>(area.w) * area.h;
	return sprite;
}

int32_t MapReliefPublisher::spriteOf(const std::shared_ptr<IImage> & image, int owner)
{
	const SpriteKey key(image.get(), owner);
	const auto known = sprites.find(key);
	if(known != sprites.end())
		return known->second.id;
	return sprites.emplace(key, readSprite(image)).first->second.id;
}

void MapReliefPublisher::addObjects(MapRenderer & renderer, MapRendererAdventureContext & context, const int3 & corner)
{
	constexpr int size = chunkTiles * chunksAcross;
	std::vector<const CGObjectInstance *> objects;
	for(const auto * object : GAME->map().getMap()->getObjects())
		if(object && object->appearance && isWithin(object->anchorPos(), corner, size) && isSeen(context, *object))
			objects.push_back(object);
	std::sort(objects.begin(), objects.end(), CMap::compareObjectBlitOrder);
	for(const auto * object : objects)
	{
		const auto anchor = object->anchorPos();
		const auto alpha = static_cast<int32_t>(std::round(255 * context.objectTransparency(object->id, anchor)));
		if(alpha == 0)
			continue;
		const auto offset = context.objectImageOffset(object->id, anchor);
		const auto kind = kindOf(context, *object);
		for(const auto & image : renderer.objectImages(context, *object))
		{
			const auto owner = ownerOf(*object);
			const auto sprite = spriteOf(image, owner);
			const auto & drawn = sprites.at({image.get(), owner});
			const auto place = Point(anchor.x * tilePixels, anchor.y * tilePixels) + offset + Point(tilePixels, tilePixels);
			const auto start = place - image->dimensions() + Point(drawn.left, drawn.top);
			shown.insert(shown.end(), {object->id.getNum(), sprite, start.x, start.y, place.x, place.y, alpha, kind});
		}
	}
}

void MapReliefPublisher::addPath(MapRenderer & renderer, MapRendererAdventureContext & context, const int3 & corner)
{
	const auto * path = context.currentPath();
	if(!path)
		return;
	constexpr int size = chunkTiles * chunksAcross;
	for(const auto & node : path->nodes)
	{
		const auto image = isWithin(node.coord, corner, size) ? renderer.pathImage(context, node.coord) : nullptr;
		if(!image)
			continue;
		const auto sprite = spriteOf(image, hiddenOwner);
		const auto & drawn = sprites.at({image.get(), hiddenOwner});
		const Point start(node.coord.x * tilePixels, node.coord.y * tilePixels);
		shown.insert(shown.end(), {hiddenOwner, sprite, start.x + drawn.left, start.y + drawn.top, start.x + tilePixels, start.y + tilePixels, 255, FLAT | PATH});
	}
}

void MapReliefPublisher::send(const std::vector<int32_t> & header, const std::vector<uint8_t> & tiles) const
{
	packet.clear();
	packet.reserve(header.size() * sizeof(int32_t) + tiles.size() + newPixels.size() + (shown.size() + newSprites.size() + newChunks.size()) * sizeof(int32_t));
	appendBytes(header);
	appendBytes(shown);
	appendBytes(newSprites);
	appendBytes(newChunks);
	packet.insert(packet.end(), tiles.begin(), tiles.end());
	packet.insert(packet.end(), newPixels.begin(), newPixels.end());
#ifdef __EMSCRIPTEN__
	isPending.store(true);
	isCopying.store(true);
	MAIN_THREAD_ASYNC_EM_ASM({
		const packets = window.goonkMapRelief || (window.goonkMapRelief = []);
		packets.push(HEAPU8.slice($0, $0 + $1).buffer);
		Module._vcmiMapReliefCopied();
	}, packet.data(), packet.size());
#endif
}

void MapReliefPublisher::publish(MapRenderer & renderer, const std::shared_ptr<IMapRendererContext> & context, const MapViewModel & model)
{
	if(!isWanted.load() || isPending.load() || isCopying.load() || SDL_GetTicks() - lastPublished < publishInterval)
		return;
	lastPublished = SDL_GetTicks();
	const auto generation = wantedGeneration.load();
	if(generation != shownGeneration || model.getLevel() != shownLevel)
		restart(generation, model.getLevel());

	const auto tileSize = model.getSingleTileSize();
	const auto middle = model.getMapViewCenter();
	const Point center(middle.x * tilePixels / tileSize.x, middle.y * tilePixels / tileSize.y);
	const auto corner = firstTile(center, model.getLevel());
	const auto adventure = std::dynamic_pointer_cast<MapRendererAdventureContext>(context);
	shown.clear();
	newSprites.clear();
	newChunks.clear();
	newPixels.clear();
	if(spritePixels > mostSpritePixels)
		forgetSprites();
	std::vector<uint8_t> tiles;
	if(adventure)
	{
		tiles = describeTiles(*adventure, corner);
		addChunks(renderer, *adventure, corner, center);
		addObjects(renderer, *adventure, corner);
		addPath(renderer, *adventure, corner);
	}
	const auto size = context->getMapSize();
	const auto count = [](const std::vector<int32_t> & values, size_t fields)
	{
		return static_cast<int32_t>(values.size() / fields);
	};
	const std::vector<int32_t> header{packetVersion, generation, adventure ? 1 : 0, size.x, size.y, model.getLevel(), center.x, center.y, corner.x, corner.y, count(shown, 8), count(newSprites, 4), count(newChunks, 3), static_cast<int32_t>(tiles.size())};
	auto list = header;
	list.insert(list.end(), shown.begin(), shown.end());
	if(list == previousList && tiles == previousTiles && newChunks.empty() && newSprites.empty())
		return;
	send(header, tiles);
	previousList = std::move(list);
	previousTiles = std::move(tiles);
}

#ifdef __EMSCRIPTEN__
extern "C" void EMSCRIPTEN_KEEPALIVE vcmiMapRelief(int wanted)
{
	if(wanted != 0)
		wantedGeneration.fetch_add(1);
	isPending.store(false);
	isWanted.store(wanted != 0);
}

extern "C" void EMSCRIPTEN_KEEPALIVE vcmiMapReliefCopied()
{
	isCopying.store(false);
}

extern "C" void EMSCRIPTEN_KEEPALIVE vcmiMapReliefAck()
{
	isPending.store(false);
}
#endif
