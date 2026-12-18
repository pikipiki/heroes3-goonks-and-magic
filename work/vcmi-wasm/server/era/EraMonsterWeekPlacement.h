#pragma once

#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/era/EraMonsterWeek.h"
#include "../../lib/mapObjectConstructors/CObjectClassesHandler.h"
#include "../../lib/mapObjects/CGCreature.h"
#include "../../lib/mapObjects/CGResource.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../../lib/networkPacks/StackLocation.h"
#include "../CGameHandler.h"
#include "EraAdventureServicesCommon.h"
#include "EraTownBannerRuntime.h"

namespace era_compat::monster_week
{
inline bool permits(const IGameInfoCallback & world, era_bridge::WogOption option)
{
	return era_bridge::enhanced_skills::enabled(world, option);
}

inline void placeResource(CGameHandler & handler, const int3 & position, GameResID type)
{
	auto pile = std::dynamic_pointer_cast<CGResource>(handler.createNewObject(position, Obj::RESOURCE, MapObjectSubID(type.getNum())));
	const bool common = type == GameResID::WOOD || type == GameResID::ORE;
	const bool gold = type == GameResID::GOLD;
	const auto amount = handler.getRandomGenerator().nextInt(common ? 6 : gold ? 5 : 3, common || gold ? 10 : 6);
	pile->setAmount(gold ? amount * 100 : amount);
	handler.newObject(pile, PlayerColor::NEUTRAL);
}

inline ObjectInstanceID placeMonster(CGameHandler & handler, const int3 & position, CreatureID type, bool bannerAllowed)
{
	auto group = std::dynamic_pointer_cast<CGCreature>(handler.createNewObject(position, Obj::MONSTER, type));
	const int week = (handler.gameInfo().getDate(Date::DAY) - 1) / 7 + 1;
	const int growth = type.toCreature()->getGrowth();
	const int amount = std::clamp(std::max(1, growth / 2) * week, 1, 4095);
	group->initialCharacter = CGCreature::Character::HOSTILE;
	group->neverFlees = true;
	group->notGrowingTeam = true;
	group->upgradedStackPresence = CGCreature::UpgradedStackPresence::NEVER;
	group->temppower = amount * 1000;
	group->addToSlot(SlotID(0), std::make_unique<CStackInstance>(&handler.gameInfo(), type, amount));
	if(bannerAllowed && handler.getRandomGenerator().nextInt(9) == 0)
		group->gainedArtifact = town_banners::banner();
	handler.newObject(group, PlayerColor::NEUTRAL);
	return group->id;
}

inline void placeWeeklyObjects(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	if(!enabled(world) || world.getDate(Date::DAY) <= 1 || world.getDate(Date::DAY_OF_WEEK) != 1)
		return;
	const auto & week = state(world);
	const bool resource = week["kind"].Integer() == Resource;
	const bool wandering = !resource && permits(world, era_bridge::WogOption::MonsterWeekWandering);
	const bool stationary = !resource && permits(world, era_bridge::WogOption::MonsterWeekStationary);
	if(resource ? !permits(world, era_bridge::WogOption::MonsterWeekResources) : (!wandering && !stationary))
		return;
	const auto subtype = week["subtype"].Integer();
	if(!resource && subtype == static_cast<int>(CreatureID::NONE))
		return;
	const auto & map = handler.gameState().getMap();
	const auto side = std::min(map.width, map.height);
	const int objects = std::clamp(2 * ((side - 1) / 36), 1, 12) * (resource ? 4 : 2);
	std::vector<int3> tiles;
	handler.gameState().getFreeTiles(tiles, !resource);
	RandomGeneratorUtil::randomShuffle(tiles, handler.getRandomGenerator());

	EraGameplayChange packet;
	packet.system = "monsterWeek";
	packet.state = week;
	auto & roaming = packet.state["wandering"].Vector();
	const int limit = wandering ? std::max(0, std::min(objects, 48 - static_cast<int>(roaming.size()))) : objects;
	const auto banner = town_banners::banner();
	const bool bannerAllowed = !map_rules::state(world)["sourceOptions"]["234"].Bool() && banner.hasValue() && world.isAllowed(banner);
	int placed = 0;
	for(const auto & position : tiles)
	{
		if(placed >= limit)
			break;
		if(!adventure_services::freeLand(map, position) || map.getTile(position).hasRoad())
			continue;
		if(resource)
			placeResource(handler, position, GameResID(subtype));
		else
		{
			const auto object = placeMonster(handler, position, CreatureID(subtype), bannerAllowed);
			if(wandering)
			{
				JsonNode entry;
				entry.Integer() = object.getNum();
				roaming.push_back(std::move(entry));
			}
		}
		++placed;
	}
	if(wandering && placed)
		handler.sendAndApply(packet);
}

inline void moveWandering(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	if(!enabled(world) || !permits(world, era_bridge::WogOption::MonsterWeekWandering))
		return;
	const auto & saved = state(world)["wandering"].Vector();
	if(saved.empty())
		return;
	const auto & map = handler.gameState().getMap();
	auto moves = int3::getDirs();
	JsonVector surviving;
	for(const auto & entry : saved)
	{
		const auto * group = dynamic_cast<const CGCreature *>(world.getObj(ObjectInstanceID(entry.Integer()), false));
		if(!group)
			continue;
		surviving.push_back(entry);
		RandomGeneratorUtil::randomShuffle(moves, handler.getRandomGenerator());
		for(const auto & direction : moves)
		{
			const auto next = group->visitablePos() + direction;
			if(!adventure_services::freeLand(map, next))
				continue;
			const auto guard = world.guardingCreaturePosition(next);
			if(guard.isValid() && guard != group->visitablePos())
				continue;
			ChangeObjPos packet;
			packet.objid = group->id;
			packet.nPos = next;
			packet.initiator = PlayerColor::NEUTRAL;
			handler.sendAndApply(packet);
			break;
		}
	}
	if(surviving.size() != saved.size())
	{
		EraGameplayChange packet;
		packet.system = "monsterWeek";
		packet.state = state(world);
		packet.state["wandering"].Vector() = std::move(surviving);
		handler.sendAndApply(packet);
	}
}
}
