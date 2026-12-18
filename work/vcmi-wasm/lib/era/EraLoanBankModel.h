#pragma once

#include "EraLoanBankRules.h"
#include "EraMapRulesModel.h"
#include "EraMithrilModel.h"
#include "../mapObjects/CGTownInstance.h"

namespace era_compat::loan_bank
{
inline bool enabled(const IGameInfoCallback & world)
{
	return map_rules::state(world)["rules"]["105"].Bool();
}

inline bool available(const IGameInfoCallback & world, const CGTownInstance * town, PlayerColor player)
{
	return town && town->getOwner() == player && town->hasBuilt(BuildingID::MARKETPLACE) && enabled(world);
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["loanBank"];
}

inline const JsonNode & loan(const IGameInfoCallback & world, PlayerColor player)
{
	return state(world)[std::to_string(player.getNum())];
}

inline bool supportedResource(const IGameInfoCallback & world, GameResID id)
{
	const auto & resources = LIBRARY->resourceTypeHandler->getAllObjects();
	if(!vstd::contains(resources, id))
		return false;
	return id.getNum() < GameResID::COUNT
		|| (mithril::enabled(world) && id.toResource()->getJsonKey() == "mithril");
}

inline int64_t offerLimit(const IGameInfoCallback & world, PlayerColor player, GameResID resource)
{
	if(!supportedResource(world, resource))
		return 0;
	const int64_t funds = world.getResource(player, resource);
	const auto limit = era_bridge::loan_bank::principalLimit(world.getDate(Date::DAY), resource == GameResID::GOLD);
	return std::min(limit, std::numeric_limits<int32_t>::max() - funds);
}
}
