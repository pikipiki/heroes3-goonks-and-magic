#pragma once

#include "../../lib/Point.h"
#include "../../lib/constants/EntityIdentifiers.h"
#include "../../lib/int3.h"

struct SDL_Surface;
class IImage;
class IMapRendererContext;
class MapRenderer;
class MapRendererAdventureContext;
class MapViewModel;

struct MapReliefSprite
{
	int32_t id = 0;
	int32_t left = 0;
	int32_t top = 0;
	int32_t width = 0;
	int32_t height = 0;
	std::shared_ptr<IImage> image;
};

class MapReliefPublisher
{
	static constexpr int chunkTiles = 8;
	static constexpr int chunksAcross = 8;
	static constexpr int tilePixels = 32;

	struct SentChunk
	{
		int32_t column = -1;
		int32_t row = -1;
		uint64_t seen = 0;
	};

	using SpriteKey = std::pair<const IImage *, int>;

	struct SurfaceDeleter
	{
		void operator()(SDL_Surface * surface) const;
	};
	using SurfacePtr = std::unique_ptr<SDL_Surface, SurfaceDeleter>;

	std::map<SpriteKey, MapReliefSprite> sprites;
	size_t spritePixels = 0;
	std::array<SentChunk, chunksAcross * chunksAcross> sentChunks;
	std::vector<int32_t> previousList;
	std::vector<uint8_t> previousTiles;
	std::vector<uint8_t> newPixels;
	std::vector<int32_t> newSprites;
	std::vector<int32_t> newChunks;
	std::vector<int32_t> shown;
	int shownGeneration = 0;
	int shownLevel = -1;
	uint32_t lastPublished = 0;

	void forgetSprites();
	void restart(int generation, int level);
	int3 firstTile(const Point & center, int level) const;
	uint64_t seenTiles(const IMapRendererContext & context, const int3 & corner) const;
	void addChunks(MapRenderer & renderer, IMapRendererContext & context, const int3 & corner, const Point & center);
	void addChunk(MapRenderer & renderer, IMapRendererContext & context, const int3 & corner);
	std::vector<uint8_t> describeTiles(const MapRendererAdventureContext & context, const int3 & corner) const;
	void addObjects(MapRenderer & renderer, MapRendererAdventureContext & context, const int3 & corner);
	void addPath(MapRenderer & renderer, MapRendererAdventureContext & context, const int3 & corner);
	int32_t spriteOf(const std::shared_ptr<IImage> & image, int owner);
	static SurfacePtr drawOver(const std::shared_ptr<IImage> & image, uint32_t background);
	MapReliefSprite readSprite(const std::shared_ptr<IImage> & image);
	void send(const std::vector<int32_t> & header, const std::vector<uint8_t> & tiles) const;

public:
	void publish(MapRenderer & renderer, const std::shared_ptr<IMapRendererContext> & context, const MapViewModel & model);
};
