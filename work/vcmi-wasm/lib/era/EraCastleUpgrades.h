#pragma once

#include "EraMithrilModel.h"
#include "EraCreaturePrices.h"

namespace era_compat::castle_upgrades
{
inline bool enabled(const IGameInfoCallback & world)
{
	return map_rules::state(world)["rules"]["45"].Bool();
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["castleUpgrades"];
}

inline const JsonNode & levels(const IGameInfoCallback & world, const CGTownInstance & town)
{
	return state(world)[std::to_string(town.id.getNum())];
}

inline bool hall(BuildingID building)
{
	return building == BuildingID::CITY_HALL || building == BuildingID::CAPITOL;
}

inline int growthBonus(const IGameInfoCallback & world, const CGTownInstance & town, int tier)
{
	return enabled(world) ? static_cast<int>(levels(world, town)["growth"][std::to_string(tier)].Integer()) : 0;
}

inline GameResID hallCurrency(const IGameInfoCallback & world, const CGTownInstance & town)
{
	if(mithril::enabled(world))
		for(const auto id : LIBRARY->resourceTypeHandler->getAllObjects())
			if(id.toResource()->getJsonKey() == "mithril")
				return id;

	const auto & roster = town.getTown()->creatures;
	if(roster.size() >= 7 && roster[6].size() >= 2)
	{
		const auto price = creature_prices::get(world, *roster[6][1].toCreature());
		for(const auto rare : {GameResID::MERCURY, GameResID::SULFUR, GameResID::CRYSTAL, GameResID::GEMS})
			if(price[GameResID(rare)] > 0)
				return GameResID(rare);
	}
	const auto faction = town.getFactionID();
	if(faction == FactionID::INFERNO || faction == FactionID::NECROPOLIS || faction == FactionID::CONFLUX)
		return GameResID(GameResID::MERCURY);
	if(faction == FactionID::DUNGEON || faction == FactionID::FORTRESS)
		return GameResID(GameResID::SULFUR);
	if(faction == FactionID::RAMPART || faction == FactionID::STRONGHOLD)
		return GameResID(GameResID::CRYSTAL);
	return GameResID(GameResID::GEMS);
}

struct Quote
{
	int tier = -1;
	int bonus = 0;
	int current = 0;
	ResourceSet cost;
	bool availableToday = false;
};

inline std::optional<Quote> quote(const IGameInfoCallback & world, const CGTownInstance & town, BuildingID building)
{
	if(!enabled(world) || !town.hasBuilt(building))
		return {};
	const auto & saved = levels(world, town);
	Quote result;
	result.availableToday = saved["day"].Integer() != world.getDate(Date::DAY);
	if(hall(building))
	{
		result.current = static_cast<int>(saved["gold"].Integer());
		result.bonus = 1000;
		const int64_t quantity = int64_t{result.current} / 1000 + 5;
		if(quantity * 1000 > std::numeric_limits<int32_t>::max())
			return {};
		const auto resource = hallCurrency(world, town);
		result.cost[GameResID::GOLD] = static_cast<int32_t>(quantity * 1000);
		result.cost[resource] = static_cast<int32_t>(quantity);
		if(resource.getNum() < GameResID::COUNT)
		{
			result.cost[GameResID::WOOD] = static_cast<int32_t>(quantity);
			result.cost[GameResID::ORE] = static_cast<int32_t>(quantity);
		}
		return result;
	}
	const int tier = building.getNum() - BuildingID::DWELL_LVL_1_UP;
	const auto & roster = town.getTown()->creatures;
	if(tier < 0 || tier >= 7 || tier >= roster.size() || roster[tier].size() < 2)
		return {};
	const auto * creature = roster[tier][1].toCreature();
	const auto basePrice = creature_prices::get(world, *creature);
	result.tier = tier;
	result.current = growthBonus(world, town, tier);
	result.bonus = std::clamp((creature->getGrowth() + 1) / 2, 1, 10);
	const int64_t counter = int64_t{result.current} / result.bonus + 1;
	if(counter * 5 > std::numeric_limits<int32_t>::max() || result.current > std::numeric_limits<int32_t>::max() - result.bonus)
		return {};
	for(const auto common : {GameResID::WOOD, GameResID::ORE})
		result.cost[GameResID(common)] = basePrice[GameResID(common)] < 5 ? static_cast<int32_t>(counter * 5) : basePrice[GameResID(common)];
	int64_t pricePerUpgrade = int64_t{basePrice[GameResID::GOLD]} * result.bonus * 5;
	if(world.getDate(Date::DAY_OF_WEEK) == 7 && map_rules::state(world)["rules"]["113"].Bool())
		pricePerUpgrade *= 2;
	if(pricePerUpgrade < 0 || pricePerUpgrade > std::numeric_limits<int32_t>::max() / counter)
		return {};
	const int64_t gold = pricePerUpgrade * counter;
	result.cost[GameResID::GOLD] = static_cast<int32_t>((gold / 100) * 100);
	for(const auto rare : {GameResID::MERCURY, GameResID::SULFUR, GameResID::CRYSTAL, GameResID::GEMS})
		if(basePrice[GameResID(rare)] > 0)
		{
			const auto price = int64_t{basePrice[GameResID(rare)]} * result.bonus * 5;
			if(price > std::numeric_limits<int32_t>::max())
				return {};
			result.cost[GameResID(rare)] = static_cast<int32_t>(price);
			break;
		}
	return result;
}
}
