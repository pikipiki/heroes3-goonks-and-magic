#pragma once

#include "../../lib/era/EraLimitedMineRules.h"
#include "../../lib/era/EraLimitedMines.h"
#include "../../lib/mapObjects/MiscObjects.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"
#include <vstd/RNG.h>

namespace era_compat::limited_mines
{
inline void close(CGameHandler & handler, const CGMine & mine)
{
	handler.setOwner(&mine, PlayerColor::NEUTRAL);
	handler.setObjPropertyValue(mine.id, ObjProperty::BLOCKVIS, 1);
}

inline void newDay(CGameHandler & handler, bool firstDay)
{
	const auto & world = handler.gameInfo();
	if(!enabled(world))
		return;
	const auto & map = world.gameState().getMap();
	auto state = reserves(world);
	state.Struct();
	const auto minimum = era_bridge::limited_mines::minimumDays(map.width, map.levels());
	for(const auto * mine : map.getObjects<CGMine>())
	{
		if(mine->ID != Obj::MINE)
			continue;
		auto & days = state[std::to_string(mine->id.getNum())];
		if(days.isNull())
		{
			days.Integer() = handler.getRandomGenerator().nextInt(minimum, 2 * minimum);
			continue;
		}
		if(firstDay || !mine->getOwner().isValidPlayer())
			continue;

		days.Integer() = era_bridge::limited_mines::afterDayOfProduction(static_cast<int>(days.Integer()));
		if(days.Integer() == 0)
			close(handler, *mine);
	}
	if(state == reserves(world))
		return;
	EraGameplayChange packet;
	packet.system = "limitedMines";
	packet.state = std::move(state);
	handler.sendAndApply(packet);
}
}
