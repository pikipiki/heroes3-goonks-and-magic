#pragma once

#include "../callback/IGameInfoCallback.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapObjects/CRewardableObject.h"
#include "../mapObjects/ObjectTemplate.h"
#include "EraClassicWogOptions.h"
#include "EraSorceryRemoteVisitRules.h"

namespace era_compat::sorcery_remote
{
inline bool supported(const CGObjectInstance & object)
{
	switch(object.ID.getNum())
	{
		case Obj::LEARNING_STONE:
		case Obj::STAR_AXIS:
		case Obj::GARDEN_OF_REVELATION:
		case Obj::WINDMILL:
		case Obj::WATER_WHEEL:
		case Obj::MYSTICAL_GARDEN:
			return true;
		default:
			return object.appearance && warehouseAnimation(object.appearance->animationFile.getName()) && dynamic_cast<const CRewardableObject *>(&object);
	}
}

inline bool canVisit(const IGameInfoCallback & world, const CGHeroInstance & hero, const CGObjectInstance & object)
{
	if(!era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::SorceryRemoteVisits) || hero.isGarrisoned() || !object.isVisitable()
	   || !supported(object))
		return false;
	if(const auto * rewardable = dynamic_cast<const CRewardableObject *>(&object); rewardable && rewardable->stacksCount() > 0)
		return false;
	const int rank = hero.getSecSkillLevel(SecondarySkill::SORCERY);
	if(rank < 3)
		return false;
	const auto from = hero.visitablePos();
	const auto to = object.visitablePos();
	return reachable({.x = from.x, .y = from.y, .floor = from.z}, {.x = to.x, .y = to.y, .floor = to.z}, hero.level, rank)
		&& world.isVisibleFor(to, hero.getOwner()) && !world.guardingCreaturePosition(to).isValid() && !object.wasVisited(&hero);
}
}
