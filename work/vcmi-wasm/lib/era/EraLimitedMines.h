#pragma once

#include "../callback/IGameInfoCallback.h"
#include "../gameState/CGameState.h"
#include "../mapping/CMap.h"
#include "EraClassicWogOptions.h"
#include "EraWogOptions.h"
#include <optional>

namespace era_compat::limited_mines
{
inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::LimitedMines);
}

inline const JsonNode & reserves(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["limitedMines"];
}

inline std::optional<int> remaining(const IGameInfoCallback & world, ObjectInstanceID mine)
{
	if(!enabled(world))
		return std::nullopt;

	const auto & value = reserves(world)[std::to_string(mine.getNum())];
	if(!value.isNumber())
		return std::nullopt;

	return static_cast<int>(value.Integer());
}

inline bool exhausted(const IGameInfoCallback & world, ObjectInstanceID mine)
{
	return remaining(world, mine) == 0;
}
}
