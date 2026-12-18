#pragma once

#include "EraEnhancedCommanderModel.h"
#include "EraWogOptions.h"
#include "../IGameSettings.h"
#include "../StartInfo.h"
#include "../callback/IGameInfoCallback.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapObjects/CGTownInstance.h"

namespace era_bridge::commander_recruitment
{
inline constexpr int cost = 1000;

inline bool enabled(const IGameInfoCallback & world)
{
	const auto * start = world.getStartInfo();
	return start && start->mode != EStartMode::CAMPAIGN && world.getSettings().getBoolean(EGameSettings::MODULE_COMMANDERS)
		&& wogOptionEnabled(world, WogOption::CommanderClassChoice, false);
}

inline bool eligible(const CGTownInstance & town, const CGHeroInstance & hero)
{
	return town.hasBuilt(BuildingID::TAVERN) && town.getOwner() == hero.getOwner() && town.getVisitingHero() == &hero;
}
}
