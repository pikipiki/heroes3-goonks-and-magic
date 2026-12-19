#pragma once

#include "../CPlayerState.h"
#include "../gameState/CGameState.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapping/CMap.h"
#include "EraClassicWogOptions.h"
#include "EraEspionageRules.h"

namespace era_compat::espionage
{
using namespace era_bridge::espionage;

struct Spy
{
	Assignment assignment = Assignment::None;
	ObjectInstanceID town = ObjectInstanceID::NONE;
	int departed = 0;
	int rank = 0;
	int operationsDay = 0;
	int operations = 0;
};

inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::Espionage);
}

inline std::string key(const CGHeroInstance & hero)
{
	return std::to_string(hero.getHeroTypeID().getNum());
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["espionage"];
}

inline Spy spy(const IGameInfoCallback & world, const CGHeroInstance & hero)
{
	const auto & row = state(world)[key(hero)];
	const auto assignment = row["assignment"].Integer();
	if(row["owner"].isNull() || row["owner"].Integer() != hero.getOwner().getNum() || assignment < 0 || assignment > static_cast<int>(Assignment::Protecting))
		return {};
	return {
		static_cast<Assignment>(assignment),
		row["town"].isNull() ? ObjectInstanceID::NONE : ObjectInstanceID(row["town"].Integer()),
		static_cast<int>(row["departed"].Integer()),
		static_cast<int>(row["rank"].Integer()),
		static_cast<int>(row["operationsDay"].Integer()),
		static_cast<int>(row["operations"].Integer()),
	};
}

inline bool eligible(const IGameInfoCallback & world, const CGHeroInstance & hero)
{
	const auto * player = world.getPlayerState(hero.getOwner(), false);
	return enabled(world) && player && player->isHuman() && hero.getSecSkillLevel(SecondarySkill::SCOUTING) > 0;
}
}
