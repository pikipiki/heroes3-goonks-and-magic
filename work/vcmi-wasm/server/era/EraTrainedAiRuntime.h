#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/StartInfo.h"
#include "../../lib/entities/hero/CHeroClass.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraTrainedAiRules.h"
#include "../../lib/era/EraWogOptions.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../CGameHandler.h"
#include <vstd/RNG.h>

namespace era_compat::trained_ai
{
inline void grant(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto & game = handler.gameInfo();
	const auto * start = game.getStartInfo();
	if(!start || !hero.getOwner().isValidPlayer() || !era_bridge::classicWogOptionEnabled(game, era_bridge::WogOption::TrainedAi))
		return;

	const auto * owner = game.getPlayerState(hero.getOwner());
	if(!owner || owner->isHuman())
		return;

	auto & random = handler.getRandomGenerator();
	if(!era_bridge::trained_ai::succeeds(static_cast<int>(start->getDifficulty()), random.nextInt(3)))
		return;

	const auto * heroClass = hero.getHeroClass();
	if(heroClass->getModScope() != "core")
		return;
	const auto bonus = era_bridge::trained_ai::attribute(heroClass->getIndex(), random.nextInt(5));
	if(!bonus)
		return;

	SetPrimarySkill skill;
	skill.id = hero.id;
	skill.which = PrimarySkill(static_cast<int>(*bonus));
	skill.mode = ChangeValueMode::RELATIVE;
	skill.val = 1;
	handler.sendAndApply(skill);
}
}
