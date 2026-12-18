#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/era/EraAdventureServiceState.h"
#include "../../lib/era/EraSourceCreatureLevels.h"
#include "../../lib/entities/faction/CFaction.h"
#include "../../lib/entities/faction/CTown.h"
#include "../../lib/entities/faction/CTownHandler.h"
#include "../../lib/modding/IdentifierStorage.h"
#include "../../lib/modding/ModScope.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../CGameHandler.h"
#include "../queries/CQuery.h"
#include "../queries/QueriesProcessor.h"

namespace era_compat::adventure_services
{
using era_bridge::adventure_services::StackChange;

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["adventureServices"];
}

inline EraGameplayChange change(const IGameInfoCallback & world)
{
	EraGameplayChange packet;
	packet.system = "adventureServices";
	packet.state = state(world);
	return packet;
}

inline void updateArmy(EraGameplayChange & packet, const CGHeroInstance & hero, const std::vector<StackChange> & stacks)
{
	++packet.state["armyRevision"].Integer();
	auto & army = packet.state["army"];
	army["hero"].Integer() = hero.id.getNum();
	army["stacks"].Vector().clear();
	for(const auto & stack : stacks)
	{
		JsonNode entry;
		entry["slot"].Integer() = stack.slot.getNum();
		entry["creature"].Integer() = stack.creature.getNum();
		entry["count"].Integer() = stack.count;
		army["stacks"].Vector().push_back(entry);
	}
}

inline CreatureID sourceCreature(int source)
{
	for(const auto & binding : era_bridge::sourceCreatureLevelBindings)
		if(binding.sourceId == source)
			{
			const auto resolved = LIBRARY->identifiers()->getIdentifier(
				ModScope::scopeGame(), "creature", std::string(binding.key), true);
			if(resolved)
				return CreatureID(*resolved);
		}
	return CreatureID::NONE;
}

inline bool human(const IGameInfoCallback & world, PlayerColor owner)
{
	const auto * player = world.getPlayerState(owner, false);
	return player && player->isHuman();
}

inline bool freeLand(const CMap & map, const int3 & position)
{
	if(!map.isInTheMap(position))
		return false;
	const auto & tile = map.getTile(position);
	return !tile.visitable() && !tile.blocked() && !tile.isWater() && tile.getTerrain()->isPassable();
}

inline void notice(CGameHandler & handler, PlayerColor player, const std::string & text)
{
	if(!human(handler.gameInfo(), player))
		return;
	InfoWindow message;
	message.player = player;
	message.text.appendTextID(text);
	handler.showInfoDialog(&message);
}

inline const CFaction * nativeFaction(FactionID id)
{
	return dynamic_cast<const CFaction *>(LIBRARY->townh->getById(id));
}

inline CreatureID recruitable(const CTown & faction, int tier, bool upgraded)
{
	if(tier < 0 || tier >= faction.creatures.size() || faction.creatures[tier].empty())
		return CreatureID::NONE;
	const auto & family = faction.creatures[tier];
	return upgraded && family.size() > 1 ? family[1] : family.front();
}
}
