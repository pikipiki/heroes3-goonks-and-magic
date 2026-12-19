#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/GameConstants.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraWogOptions.h"
#include "../CGameHandler.h"
#include <algorithm>
#include <cstddef>

namespace era_compat::team_ai
{
inline bool activeAi(const PlayerState * player)
{
	return player && player->status == EPlayerStatus::INGAME && !player->isHuman();
}

inline const PlayerState * nextAlly(const IGameInfoCallback & world, const PlayerState & source)
{
	const auto limit = PlayerColor::PLAYER_LIMIT_I;
	for(int offset = 1; offset < limit; ++offset)
	{
		const auto candidate = PlayerColor((source.getId().getNum() + offset) % limit);
		const auto * recipient = world.getPlayerState(candidate, false);
		if(activeAi(recipient) && recipient->getTeam() == source.getTeam())
			return recipient;
	}
	return nullptr;
}

inline void passResources(CGameHandler & handler, PlayerColor previous)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::TeamAi))
		return;

	const auto * source = world.getPlayerState(previous, false);
	if(!activeAi(source) || source->getTeam() == TeamID::NO_TEAM || source->resources.empty())
		return;

	const auto * recipient = nextAlly(world, *source);
	if(!recipient)
		return;

	auto resources = source->resources;
	for(std::size_t resource = 0; resource < resources.size(); ++resource)
	{
		const auto capacity = GameConstants::PLAYER_RESOURCES_CAP - recipient->resources[resource];
		resources[resource] = static_cast<TResource>(std::clamp<TResourceCap>(capacity, 0, resources[resource]));
	}
	handler.giveResources(previous, -resources);
	handler.giveResources(recipient->getId(), resources);
}
}
