#pragma once

#include "../../lib/era/EraSorceryRemoteVisit.h"
#include "EraFreelancerDialogs.h"

namespace era_compat::sorcery_remote
{
inline bool tryVisit(CGameHandler & handler, PlayerColor owner, ObjectInstanceID heroId, ObjectInstanceID objectId, bool confirm)
{
	const auto & world = handler.gameInfo();
	const auto * hero = world.getHero(heroId);
	const auto * object = world.getObj(objectId);
	if(!hero || !object || hero->getOwner() != owner || !canVisit(world, *hero, *object) || handler.getVisitingHero(object))
		return false;
	if(!confirm)
	{
		handler.objectVisited(object, hero, false);
		return true;
	}

	BlockingDialog dialog(true, false);
	dialog.player = owner;
	dialog.text.appendTextID("tum-era.sorceryRemote.confirm");
	dialog.text.replaceRawString(object->getObjectName());
	dialog.components.emplace_back(ComponentType::SEC_SKILL, SecondarySkill(SecondarySkill::SORCERY), 3);
	freelancers::prompt(
		handler,
		dialog,
		[&handler, owner, heroId, objectId](std::optional<int32_t> reply)
		{
			if(reply.value_or(0) == 1)
				tryVisit(handler, owner, heroId, objectId, false);
		}
	);
	return true;
}
}
