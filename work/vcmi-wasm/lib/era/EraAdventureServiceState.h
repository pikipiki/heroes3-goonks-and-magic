#pragma once

#include "EraWogOptions.h"
#include "../CCreatureHandler.h"
#include "../GameLibrary.h"
#include "../StartInfo.h"
#include "../gameState/CGameState.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapObjects/army/CStackInstance.h"
#include "../mapping/CMap.h"

namespace era_bridge::adventure_services
{
inline bool enabled(const IGameInfoCallback & world, WogOption option)
{
	const auto * start = world.getStartInfo();
	return start && start->mode != EStartMode::CAMPAIGN && wogOptionEnabled(world, option, false);
}

struct StackChange
{
	SlotID slot;
	CreatureID creature;
	int count;
};

inline void applyArmy(CGameState & game, const JsonNode & state)
{
	const auto & previous = std::as_const(game.getMap()).eraGameplayState["adventureServices"];
	const auto revision = state["armyRevision"].Integer();
	if(revision == previous["armyRevision"].Integer())
		return;
	const auto & army = state["army"];
	const auto id = army["hero"].Integer();
	if(revision != previous["armyRevision"].Integer() + 1 || id < 0 || !army["stacks"].isVector())
		throw std::runtime_error("Invalid WoG army service transaction");
	auto * hero = game.getHero(ObjectInstanceID(id));
	if(!hero)
		throw std::runtime_error("Missing WoG service hero");
	std::vector<StackChange> changes;
	std::set<int64_t> seen;
	for(const auto & entry : army["stacks"].Vector())
	{
		const auto slot = entry["slot"].Integer();
		const auto creature = entry["creature"].Integer();
		const auto count = entry["count"].Integer();
		if(!SlotID(slot).validSlot() || creature < 0 || creature >= LIBRARY->creh->objects.size()
			|| count <= 0 || count > std::numeric_limits<int>::max() || !seen.insert(slot).second)
			throw std::runtime_error("Invalid WoG service creature stack");
		changes.push_back({SlotID(slot), CreatureID(creature), static_cast<int>(count)});
	}
	for(const auto & change : changes)
	{
		if(hero->hasStackAtSlot(change.slot))
		{
			hero->setStackType(change.slot, change.creature, true);
			auto * stack = hero->getStackPtr(change.slot);
			stack->setCount(change.count);
			stack->restoreSourceExperience(0);
		}
		else
			hero->setCreature(change.slot, change.creature, change.count);
	}
}
}
