#pragma once

#include "../../lib/era/EraClassicWogOptions.h"
#include "EraAdventureServicePlacement.h"
#include <vstd/RNG.h>

namespace era_compat::adventure_replacements
{
inline bool fits(const CMap & map, const CGObjectInstance & object, const ObjectTemplate & appearance)
{
	const auto anchor = object.visitablePos() + appearance.getVisitableOffset();
	for(const auto & offset : appearance.getBlockedOffsets())
	{
		const auto position = anchor + offset;
		if(!map.isInTheMap(position))
			return false;
		const auto & tile = map.getTile(position);
		const auto occupied = [&object](ObjectInstanceID id)
		{
			return id != object.id;
		};
		if(tile.isWater() || !tile.getTerrain()->isPassable() || tile.sourceForceBlocked || tile.sourceForceVisitable
		   || std::any_of(tile.blockingObjects.begin(), tile.blockingObjects.end(), occupied)
		   || std::any_of(tile.visitableObjects.begin(), tile.visitableObjects.end(), occupied))
			return false;
	}
	return true;
}

struct Plan
{
	era_bridge::WogOption option;
	const char * group;
	const char * subtype;
	int chance;
	bool keepLast;
	bool (*candidate)(const CGObjectInstance &);
};

inline void place(CGameHandler & handler, const Plan & plan)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::classicWogOptionEnabled(world, plan.option))
		return;

	const auto * identifiers = LIBRARY->identifiers();
	const auto group = identifiers->getIdentifier(ModScope::scopeGame(), "object", plan.group, true);
	if(!group)
		return;
	const MapObjectID objectType(*group);
	const auto indexed = identifiers->getIdentifier(ModScope::scopeGame(), LIBRARY->objtypeh->getJsonKey(objectType), plan.subtype, true);
	if(!indexed)
		return;

	const MapObjectSubID subtype(*indexed);
	const auto type = LIBRARY->objtypeh->getHandlerFor(objectType, subtype);
	const auto & map = handler.gameState().getMap();
	std::vector<ObjectInstanceID> eligible;
	for(const auto & object : map.objects)
		if(object && plan.candidate(*object))
			eligible.push_back(object->id);

	if(plan.keepLast && !eligible.empty())
		eligible.pop_back();
	for(const auto id : eligible)
	{
		const auto * object = world.getObj(id);
		if(!object || handler.getRandomGenerator().nextInt(0, 99) >= plan.chance)
			continue;
		const auto position = object->visitablePos();
		const auto templates = type->getTemplates(map.getTile(position).getTerrainID());
		if(templates.empty() || !fits(map, *object, *templates.front()))
			continue;
		auto created = handler.createNewObject(position, objectType, subtype);
		RemoveObject removed;
		removed.objectID = id;
		removed.initiator = PlayerColor::NEUTRAL;
		handler.sendAndApply(removed);
		handler.newObject(created, PlayerColor::NEUTRAL);
	}
}
inline bool marketCandidate(const CGObjectInstance & object)
{
	return object.ID == Obj::MARLETTO_TOWER || object.ID == Obj::RALLY_FLAG
		|| (object.ID == Obj::CREATURE_BANK && (object.subID.getNum() == 2 || object.subID.getNum() == 3));
}

inline bool schoolBanks(const CGObjectInstance & object)
{
	return object.ID == Obj::CREATURE_BANK && (object.subID.getNum() == 2 || object.subID.getNum() == 3);
}

inline void firstDay(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::wogOptionEnabled(world, era_bridge::WogOption::Replacements, true))
		return;
	using enum era_bridge::WogOption;
	place(handler, {MarketOfTime, "wake-of-gods.mapdecorations:marketOfTimeoG", "wake-of-gods.mapdecorations:marketOfTimeWoG", 10, false, marketCandidate});
	place(
		handler,
		{BattleAcademy,
		 "wake-of-gods.mapdecorations:zobj026",
		 "wake-of-gods.mapdecorations:zobj026",
		 40,
		 true,
		 [](const CGObjectInstance & object)
		 {
			 return object.ID == Obj::DRAGON_UTOPIA;
		 }}
	);
	place(handler, {SchoolOfWizardry, "wake-of-gods.mapdecorations:ztower1", "wake-of-gods.mapdecorations:ztower1", 70, true, schoolBanks});
	place(
		handler,
		{SchoolOfWizardry,
		 "wake-of-gods.mapdecorations:ztower1",
		 "wake-of-gods.mapdecorations:ztower1",
		 75,
		 true,
		 [](const CGObjectInstance & object)
		 {
			 return object.ID == Obj::RALLY_FLAG;
		 }}
	);
	place(
		handler,
		{SchoolOfWizardry,
		 "wake-of-gods.mapdecorations:ztower1",
		 "wake-of-gods.mapdecorations:ztower1",
		 25,
		 true,
		 [](const CGObjectInstance & object)
		 {
			 return object.ID == Obj::MARLETTO_TOWER;
		 }}
	);
}
}
