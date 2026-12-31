/*
 * BattleObstacleController.cpp, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#include "StdInc.h"
#include "BattleObstacleController.h"

#include "BattleInterface.h"
#include "BattleFieldController.h"
#include "BattleAnimationClasses.h"
#include "BattleStacksController.h"
#include "BattleRenderer.h"
#include "CreatureAnimation.h"

#include "../CPlayerInterface.h"
#include "../MobileBridge.h"
#include "../GameEngine.h"
#include "../media/ISoundPlayer.h"
#include "../render/CAnimation.h"
#include "../render/Canvas.h"
#include "../render/IRenderHandler.h"

#include "../../lib/battle/CObstacleInstance.h"
#include "../../lib/ObstacleHandler.h"
#include "../../lib/battle/CPlayerBattleCallback.h"
#include "../../lib/BattleFieldHandler.h"
#include "../../lib/serializer/JsonDeserializer.h"

#include <SDL_surface.h>

#include <atomic>
#ifdef __EMSCRIPTEN__
#	include <emscripten.h>
#endif

namespace
{
	constexpr int RAISED_WORD_BITS = 32;
	constexpr int OBSTACLE_SHEET_WIDTH = 1024;

	std::atomic_bool areObstaclesShared{false};
	std::atomic<uint32_t> obstacleSharing{0};
	std::array<std::atomic<uint32_t>, 2> raisedObstacles{};

	bool isScenery(const CObstacleInstance & obstacle)
	{
		const bool isPlacedByMap = obstacle.obstacleType == CObstacleInstance::USUAL || obstacle.obstacleType == CObstacleInstance::ABSOLUTE_OBSTACLE;
		const int limit = RAISED_WORD_BITS * static_cast<int>(raisedObstacles.size());

		return isPlacedByMap && obstacle.uniqueID >= 0 && obstacle.uniqueID < limit;
	}

	bool isRaised(const CObstacleInstance & obstacle)
	{
		if (!areObstaclesShared.load() || !isMobileVerticalBattleActive() || !isScenery(obstacle))
			return false;

		const uint32_t word = raisedObstacles[obstacle.uniqueID / RAISED_WORD_BITS].load();

		return (word >> (obstacle.uniqueID % RAISED_WORD_BITS)) & 1u;
	}

	void raiseObstacles(uint32_t first, uint32_t second)
	{
		raisedObstacles[0].store(first);
		raisedObstacles[1].store(second);
	}

	struct SharedObstacle
	{
		std::shared_ptr<IImage> image;
		Point sheetPlace;
	};

	void sendObstacles(const JsonNode & scenery, const std::vector<SharedObstacle> & shared, int height)
	{
#ifdef __EMSCRIPTEN__
		auto sheet = SDL_CreateRGBSurfaceWithFormat(0, OBSTACLE_SHEET_WIDTH, height, 32, SDL_PIXELFORMAT_ARGB8888);

		if (!sheet)
			return;

		SDL_FillRect(sheet, nullptr, 0);
		{
			auto canvas = Canvas::createFromSurface(sheet, CanvasScalingPolicy::IGNORE);

			for (const auto & [image, sheetPlace] : shared)
				canvas.draw(image, sheetPlace);
		}

		auto rgba = SDL_ConvertSurfaceFormat(sheet, SDL_PIXELFORMAT_RGBA32, 0);
		SDL_FreeSurface(sheet);

		if (!rgba)
			return;

		const std::string text = scenery.toCompactString();
		const size_t pixelBytes = static_cast<size_t>(OBSTACLE_SHEET_WIDTH) * height * 4;
		auto packet = static_cast<uint8_t *>(malloc(pixelBytes + text.size() + 1));

		if (packet)
		{
			memcpy(packet, rgba->pixels, pixelBytes);
			memcpy(packet + pixelBytes, text.c_str(), text.size() + 1);
			MAIN_THREAD_ASYNC_EM_ASM(({
				const start = $0;
				const width = $1;
				const height = $2;
				const size = width * height * 4;
				try {
					const scenery = JSON.parse(UTF8ToString(start + size));
					const pixels = new Uint8ClampedArray(HEAPU8.slice(start, start + size));
					window.goonkBattleObstacles = { field: scenery.field, pieces: scenery.pieces, picture: new ImageData(pixels, width, height) };
				} finally {
					_free(start);
				}
			}), packet, OBSTACLE_SHEET_WIDTH, height);
		}

		SDL_FreeSurface(rgba);
#endif
	}
}

#ifdef __EMSCRIPTEN__
extern "C" void EMSCRIPTEN_KEEPALIVE vcmiShareObstacles(int wanted)
{
	raiseObstacles(0, 0);
	areObstaclesShared.store(wanted != 0);
	++obstacleSharing;
}

extern "C" void EMSCRIPTEN_KEEPALIVE vcmiRaiseObstacles(uint32_t first, uint32_t second)
{
	raiseObstacles(first, second);
}
#endif

BattleObstacleController::BattleObstacleController(BattleInterface & owner):
	owner(owner),
	timePassed(0.f)
{
	raiseObstacles(0, 0);
	++obstacleSharing;

	auto obst = owner.getBattle()->battleGetAllObstacles();
	for(auto & elem : obst)
	{
		if ( elem->obstacleType == CObstacleInstance::MOAT )
			continue; // handled by siege controller;
		loadObstacleImage(*elem);
	}
}

void BattleObstacleController::loadObstacleImage(const CObstacleInstance & oi)
{
	AnimationPath animationName = oi.getAnimation();

	if (oi.obstacleType == CObstacleInstance::ABSOLUTE_OBSTACLE)
	{
		// obstacle uses single bitmap image for animations
		obstacleImages[oi.uniqueID] = ENGINE->renderHandler().loadImage(animationName.toType<EResType::IMAGE>(), EImageBlitMode::SIMPLE);
	}
	else
	{
		obstacleAnimations[oi.uniqueID] = ENGINE->renderHandler().loadAnimation(animationName, EImageBlitMode::SIMPLE);
		obstacleImages[oi.uniqueID] = obstacleAnimations[oi.uniqueID]->getImage(0);
	}
}

void BattleObstacleController::obstacleRemoved(const std::vector<ObstacleChanges> & obstacles)
{
	for(const auto & oi : obstacles)
	{
		auto & obstacle = oi.data["obstacle"];

		if (!obstacle.isStruct())
		{
			logGlobal->error("I don't know how to animate removal of this obstacle");
			continue;
		}

		AnimationPath animationPath;
		JsonDeserializer ser(nullptr, obstacle);
		ser.serializeStruct("appearAnimation", animationPath);

		if(animationPath.empty())
			continue;

		auto animation = ENGINE->renderHandler().loadAnimation(animationPath, EImageBlitMode::SIMPLE);
		auto first = animation->getImage(0, 0);
		if(!first)
			continue;

		//we assume here that effect graphics have the same size as the usual obstacle image
		// -> if we know how to blit obstacle, let's blit the effect in the same place
		Point whereTo = getObstaclePosition(first, obstacle);
		//AFAIK, in H3 there is no sound of obstacle removal
		owner.stacksController->addNewAnim(new EffectAnimation(owner, animationPath, whereTo, obstacle["position"].Integer(), 0, true));

		obstacleAnimations.erase(oi.id);
		obstacleImages.erase(oi.id);
		//so when multiple obstacles are removed, they show up one after another
		owner.waitForAnimations();
	}
}

void BattleObstacleController::obstaclePlaced(const std::vector<std::shared_ptr<const CObstacleInstance>> & obstacles)
{
	for(const auto & oi : obstacles)
	{
		auto side = owner.getBattle()->playerToSide(owner.curInt->playerID);

		if(!oi->visibleForSide(side, owner.getBattle()->battleHasNativeStack(side)))
			continue;

		auto animation = ENGINE->renderHandler().loadAnimation(oi->getAppearAnimation(), EImageBlitMode::SIMPLE);
		auto first = animation->getImage(0, 0);
		if(!first)
			continue;

		//we assume here that effect graphics have the same size as the usual obstacle image
		// -> if we know how to blit obstacle, let's blit the effect in the same place
		Point whereTo = getObstaclePosition(first, *oi);
		ENGINE->sound().playSound( oi->getAppearSound() );
		auto effect = new EffectAnimation(owner, oi->getAppearAnimation(), whereTo, oi->pos);
		effect->setMobileFootprint(oi->getAffectedTiles());
		owner.stacksController->addNewAnim(effect);

		//so when multiple obstacles are added, they show up one after another
		owner.waitForAnimations();

		loadObstacleImage(*oi);
	}
}

void BattleObstacleController::shareObstacles()
{
	static uint32_t sentSharing = 0;
	static std::vector<int> sentObstacles;

	if (!areObstaclesShared.load() || !isMobileVerticalBattleActive())
		return;

	const uint32_t sharing = obstacleSharing.load();
	std::vector<int> present;
	std::vector<SharedObstacle> shared;
	JsonNode pieces;
	Point next(0, 0);
	int shelf = 1;

	pieces.Vector();

	for (const auto & obstacle : owner.getBattle()->battleGetAllObstacles())
	{
		if (!isScenery(*obstacle))
			continue;

		const auto image = getObstacleImage(*obstacle);

		if (!image || image->width() > OBSTACLE_SHEET_WIDTH)
			continue;

		if (next.x + image->width() > OBSTACLE_SHEET_WIDTH)
		{
			next = Point(0, next.y + shelf);
			shelf = 1;
		}

		const bool isAbsolute = obstacle->obstacleType == CObstacleInstance::ABSOLUTE_OBSTACLE;
		const auto & info = obstacle->getInfo();
		const Point place = isAbsolute ? Point(info.width, info.height) : getObstaclePosition(image, *obstacle);
		JsonNode piece;

		piece["id"].Integer() = obstacle->uniqueID;
		piece["name"].String() = obstacle->getAnimation().getName();
		piece["isForeground"].Bool() = !isAbsolute && info.isForegroundObstacle;
		piece["x"].Integer() = place.x;
		piece["y"].Integer() = place.y;
		piece["w"].Integer() = image->width();
		piece["h"].Integer() = image->height();
		piece["left"].Integer() = next.x;
		piece["top"].Integer() = next.y;
		piece["cells"].Vector();

		for (const auto & hex : obstacle->getBlockedTiles())
		{
			const Point middle = owner.fieldController->hexPositionLocal(hex).center();
			JsonNode cell;

			cell["x"].Integer() = middle.x;
			cell["y"].Integer() = middle.y;
			piece["cells"].Vector().push_back(cell);
		}

		pieces.Vector().push_back(piece);
		present.push_back(obstacle->uniqueID);
		shared.push_back({image, next});
		next.x += image->width();
		shelf = std::max(shelf, image->height());
	}

	if (sharing == sentSharing && present == sentObstacles)
		return;

	sentSharing = sharing;
	sentObstacles = present;

	const BattleField field = owner.getBattle()->battleGetBattlefieldType();
	JsonNode scenery;

	scenery["field"].String() = field == BattleField::NONE ? "" : field.getInfo()->getJsonKey();
	scenery["pieces"] = pieces;
	sendObstacles(scenery, shared, next.y + shelf);
}

void BattleObstacleController::showAbsoluteObstacles(Canvas & canvas)
{
	shareObstacles();

	//Blit absolute obstacles
	for(auto & obstacle : owner.getBattle()->battleGetAllObstacles())
	{
		if (isRaised(*obstacle))
			continue;

		if(obstacle->obstacleType == CObstacleInstance::ABSOLUTE_OBSTACLE)
		{
			auto img = getObstacleImage(*obstacle);
			if(img)
				canvas.draw(img, Point(obstacle->getInfo().width, obstacle->getInfo().height));
		}

		if (obstacle->obstacleType == CObstacleInstance::USUAL)
		{
			if (obstacle->getInfo().isForegroundObstacle)
				continue;

			auto img = getObstacleImage(*obstacle);
			if(img)
			{
				Point p = getObstaclePosition(img, *obstacle);
				if(canvas.hasMobileUprightImages() && obstacle->obstacleType==CObstacleInstance::SPELL_CREATED){
					std::vector<Point> anchors;for(const auto hex:obstacle->getAffectedTiles())anchors.push_back(owner.fieldController->hexPositionLocal(hex).center());
					if(anchors.size()>1)canvas.drawMobileUprightFootprint(img,p,anchors);
					else canvas.drawMobileUprightAt(img,p,owner.fieldController->hexPositionLocal(obstacle->pos).center());
				}else canvas.draw(img, p);
			}
		}
	}
}

void BattleObstacleController::collectRenderableObjects(BattleRenderer & renderer)
{
	for (auto obstacle : owner.getBattle()->battleGetAllObstacles())
	{
		if (obstacle->obstacleType == CObstacleInstance::ABSOLUTE_OBSTACLE)
			continue;

		if (obstacle->obstacleType == CObstacleInstance::MOAT)
			continue;

		if (isRaised(*obstacle))
			continue;

		if (obstacle->obstacleType == CObstacleInstance::USUAL && !obstacle->getInfo().isForegroundObstacle)
			continue;

		renderer.insert(EBattleFieldLayer::OBSTACLES, obstacle->pos, [this, obstacle]( BattleRenderer::RendererRef canvas ){
			auto img = getObstacleImage(*obstacle);
			if(img)
			{
				Point p = getObstaclePosition(img, *obstacle);
				if(canvas.hasMobileUprightImages() && obstacle->obstacleType==CObstacleInstance::SPELL_CREATED){
					std::vector<Point> anchors;for(const auto hex:obstacle->getAffectedTiles())anchors.push_back(owner.fieldController->hexPositionLocal(hex).center());
					if(anchors.size()>1)canvas.drawMobileUprightFootprint(img,p,anchors);
					else canvas.drawMobileUprightAt(img,p,owner.fieldController->hexPositionLocal(obstacle->pos).center());
				}else canvas.draw(img, p);
			}
		});
	}
}

void BattleObstacleController::tick(uint32_t msPassed)
{
	timePassed += msPassed / 1000.f;
	int framesCount = timePassed * AnimationControls::getObstaclesSpeed();

	for(auto & animation : obstacleAnimations)
	{
		int frameIndex = framesCount % animation.second->size(0);
		obstacleImages[animation.first] = animation.second->getImage(frameIndex, 0);
	}
}

std::shared_ptr<IImage> BattleObstacleController::getObstacleImage(const CObstacleInstance & oi)
{
	// obstacle is not loaded yet, don't show anything
	if (obstacleImages.count(oi.uniqueID) == 0)
		return nullptr;

	return obstacleImages[oi.uniqueID];
}

Point BattleObstacleController::getObstaclePosition(std::shared_ptr<IImage> image, const CObstacleInstance & obstacle)
{
	int offset = obstacle.getAnimationYOffset(image->height());

	Rect r = owner.fieldController->hexPositionLocal(obstacle.pos);
	r.y += 42 - image->height() + offset;

	return r.topLeft();
}

Point BattleObstacleController::getObstaclePosition(std::shared_ptr<IImage> image, const JsonNode & obstacle)
{
	auto animationYOffset = obstacle["animationYOffset"].Integer();
	auto offset = image->height() % 42;

	if(obstacle["needAnimationOffsetFix"].Bool() && offset > 37)
		animationYOffset -= 42;

	offset += animationYOffset;

	Rect r = owner.fieldController->hexPositionLocal(obstacle["position"].Integer());
	r.y += 42 - image->height() + offset;

	return r.topLeft();
}
