#pragma once

#include "../../lib/era/EraCastleUpgrades.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"

namespace era_compat::castle_upgrades
{
inline bool improve(CGameHandler & handler, const CGTownInstance & town, BuildingID building, bool charge)
{
	const auto & world = handler.gameInfo();
	const auto player = town.getOwner();
	const auto * owner = world.getPlayerState(player, false);
	const auto offer = quote(world, town, building);
	if(!owner || !offer || !offer->availableToday || (charge && !owner->resources.canAfford(offer->cost)))
		return false;

	EraGameplayChange packet;
	packet.system = "castleUpgrades";
	packet.state = state(world);
	auto & entry = packet.state[std::to_string(town.id.getNum())];
	entry["day"].Integer() = world.getDate(Date::DAY);
	if(offer->tier < 0)
		entry["gold"].Integer() = offer->current + offer->bonus;
	else
		entry["growth"][std::to_string(offer->tier)].Integer() = offer->current + offer->bonus;
	if(charge)
		handler.giveResources(player, -offer->cost);
	handler.sendAndApply(packet);
	return true;
}

inline void improveForAI(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	if(!enabled(world))
		return;
	for(const auto townId : world.gameState().getMap().getAllTowns())
	{
		const auto * town = world.getTown(townId);
		const auto * owner = town ? world.getPlayerState(town->getOwner(), false) : nullptr;
		if(!owner || owner->isHuman())
			continue;

		const auto roll = handler.getRandomGenerator().nextInt(1, 1000);
		if(roll <= 50)
		{
			const BuildingID treasury(town->hasBuilt(BuildingID::CAPITOL) ? BuildingID::CAPITOL : BuildingID::CITY_HALL);
			improve(handler, *town, treasury, false);
		}
		else if(roll <= 150)
		{
			const auto tier = handler.getRandomGenerator().nextInt(0, 6);
			improve(handler, *town, BuildingID(BuildingID::DWELL_LVL_1_UP + tier), false);
		}
	}
}
}
