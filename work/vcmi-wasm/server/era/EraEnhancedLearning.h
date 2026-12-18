#pragma once

#include "../CGameHandler.h"
#include "../../lib/era/EraEnhancedSecondarySkills.h"
#include "../../lib/CPlayerState.h"
#include "../../lib/GameLibrary.h"
#include "../../lib/entities/hero/CHeroHandler.h"
#include "../../lib/gameState/CGameState.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/mapping/CMap.h"
#include "../../lib/networkPacks/PacksForClient.h"

namespace era_compat::enhanced_learning
{
inline void award(CGameHandler & handler, const CGHeroInstance & hero, TExpType limit)
{
	const auto amount = era_bridge::enhanced_skills::learningExperience(hero.getSecSkillLevel(SecondarySkill::LEARNING));
	if(!amount || hero.exp >= limit)
		return;
	SetHeroExperience experience;
	experience.id = hero.id;
	experience.mode = ChangeValueMode::RELATIVE;
	experience.val = std::min<TExpType>(amount, limit - hero.exp);
	handler.sendAndApply(experience);
	handler.expGiven(&hero);
}

inline void playerTurn(CGameHandler & handler, const PlayerState & player)
{
	const auto & world = handler.gameInfo();
	if(world.getDate(Date::DAY) <= 1 || !era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::EnhancedLearning))
		return;
	const auto & players = handler.gameState().players;
	if(std::count_if(players.begin(), players.end(), [](const auto & entry)
		{ return entry.second.status == EPlayerStatus::INGAME; }) < 2)
		return;
	const auto scenarioLevel = handler.gameState().getMap().levelLimit;
	const auto maximumLevel = scenarioLevel ? scenarioLevel : LIBRARY->heroh->maxSupportedLevel();
	const auto limit = LIBRARY->heroh->reqExp(maximumLevel);
	for(const auto * hero : player.getHeroes())
		award(handler, *hero, limit);
}
}
