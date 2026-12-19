#pragma once

#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraWarfare.h"
#include "../../lib/mapObjectConstructors/AObjectTypeHandler.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "EraAdvancedClassesRuntime.h"
#include "EraFreelancerDialogs.h"

namespace era_compat::market_of_time
{
inline constexpr int price = 2000;
inline constexpr int movement = 500;

inline bool isMarket(const CGObjectInstance & object)
{
	return object.ID == Obj::MARKET_OF_TIME || object.getObjectHandler()->getJsonKey() == "wake-of-gods.mapdecorations:marketOfTimeWoG";
}

inline void notice(CGameHandler & handler, PlayerColor owner, const char * text)
{
	InfoWindow message;
	message.player = owner;
	message.text.appendTextID(text);
	handler.showInfoDialog(&message);
}

inline bool eligible(const IGameInfoCallback & world, const CGHeroInstance & hero)
{
	const auto * owner = world.getPlayerState(hero.getOwner(), false);
	return era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::MarketOfTime) && owner && owner->isHuman();
}

inline void forget(CGameHandler & handler, ObjectInstanceID heroId, PlayerColor owner, SecondarySkill skill)
{
	const auto & world = handler.gameInfo();
	const auto * hero = world.getHero(heroId);
	if(!hero || hero->getOwner() != owner || !eligible(world, *hero) || hero->getSecSkillLevel(skill) == 0)
		return;
	if(hero->movementPointsRemaining() < movement)
	{
		notice(handler, owner, "tum-era.marketOfTime.movement");
		return;
	}
	if(world.getResource(owner, EGameResID::GOLD) < price)
	{
		notice(handler, owner, "tum-era.marketOfTime.gold");
		return;
	}

	handler.giveResource(owner, EGameResID::GOLD, -price);
	handler.setMovePoints(heroId, hero->movementPointsRemaining() - movement);
	handler.changeSecSkill(hero, skill, 0, ChangeValueMode::ABSOLUTE);
	advanced_classes::updateClass(handler, *hero);
}

inline void confirm(CGameHandler & handler, const CGHeroInstance & hero, SecondarySkill skill)
{
	BlockingDialog dialog(true, false);
	dialog.player = hero.getOwner();
	dialog.text.appendTextID("tum-era.marketOfTime.confirm");
	dialog.text.replaceNumber(price);
	dialog.text.replaceNumber(movement);
	dialog.components.emplace_back(ComponentType::SEC_SKILL, skill, hero.getSecSkillLevel(skill));
	freelancers::prompt(
		handler,
		dialog,
		[&handler, heroId = hero.id, owner = hero.getOwner(), skill](std::optional<int32_t> reply)
		{
			if(reply.value_or(0) == 1)
				forget(handler, heroId, owner, skill);
		}
	);
}

inline void visit(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto & world = handler.gameInfo();
	const auto owner = hero.getOwner();
	if(!eligible(world, hero))
		return;
	if(hero.movementPointsRemaining() < movement)
	{
		notice(handler, owner, "tum-era.marketOfTime.movement");
		return;
	}

	BlockingDialog dialog(true, true);
	dialog.player = owner;
	dialog.text.appendTextID("tum-era.marketOfTime.choose");
	std::vector<SecondarySkill> skills;
	for(const auto & [skill, rank] : hero.secSkills)
	{
		if(rank == 0 || (warfare::enabled(world) && warfare::combines(skill) && skill != SecondarySkill::ARTILLERY))
			continue;
		skills.push_back(skill);
		dialog.components.emplace_back(ComponentType::SEC_SKILL, skill, rank);
	}
	if(skills.empty())
	{
		notice(handler, owner, "tum-era.marketOfTime.empty");
		return;
	}
	freelancers::prompt(
		handler,
		dialog,
		[&handler, heroId = hero.id, owner, skills](std::optional<int32_t> reply)
		{
			const auto answer = reply.value_or(0);
			const auto * hero = handler.gameInfo().getHero(heroId);
			if(hero && hero->getOwner() == owner && answer > 0 && static_cast<std::size_t>(answer) <= skills.size())
				confirm(handler, *hero, skills[answer - 1]);
		}
	);
}
}
