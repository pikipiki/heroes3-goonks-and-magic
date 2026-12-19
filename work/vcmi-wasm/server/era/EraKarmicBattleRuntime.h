#pragma once

#include "../../lib/battle/CBattleInfoCallback.h"
#include "../../lib/battle/Unit.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraMithrilRules.h"
#include "../../lib/networkPacks/SetStackEffect.h"
#include "../queries/BattleQueries.h"
#include "EraAdventureServicesCommon.h"
#include <limits>
#include <random>
#include <vstd/RNG.h>

namespace era_compat::karmic_battles
{
using namespace era_bridge::karmic_battles;

inline bool applies(const IGameInfoCallback & world, const CBattleInfoCallback & battle)
{
	const auto * defenders = battle.battleGetArmyObject(BattleSide::DEFENDER);
	return defenders && defenders->ID == Obj::MONSTER && !defenders->getOwner().isValidPlayer() && battle.battleGetFightingHero(BattleSide::ATTACKER)
		&& era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::KarmicBattles);
}

inline std::string key(const CGHeroInstance & hero)
{
	return std::to_string(hero.getHeroTypeID().getNum());
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["karmicBattles"];
}

inline void setCounter(CGameHandler & handler, const CGHeroInstance & hero, int count)
{
	EraGameplayChange packet;
	packet.system = "karmicBattles";
	packet.state = state(handler.gameInfo());
	packet.state[key(hero)].Integer() = count;
	handler.sendAndApply(packet);
}

inline void prepare(CGameHandler & handler, const CBattleInfoCallback & battle, Plan & plan)
{
	if(!applies(handler.gameInfo(), battle))
		return;
	plan.spawned = false;
	if(plan.roll >= 0)
		return;
	const auto & hero = *battle.battleGetFightingHero(BattleSide::ATTACKER);
	const auto previous = state(handler.gameInfo())[key(hero)].Integer();
	plan.counter = static_cast<int>(std::clamp<int64_t>(previous, 1, std::numeric_limits<int>::max() / 4 - 1));
	plan.roll = handler.getRandomGenerator().nextInt(0, 9);
	if(plan.roll != 0)
		setCounter(handler, hero, ++plan.counter);
	if(plan.roll != 0 && adventure_services::human(handler.gameInfo(), hero.getOwner()))
		plan.seed = handler.getRandomGenerator().nextInt(plan.counter + 1'000'000, std::numeric_limits<int>::max());
}

inline int roll(std::mt19937 & random, int minimum, int maximum)
{
	return std::uniform_int_distribution<int>(minimum, maximum)(random);
}

inline int calculatedCreature(int counter, std::uint32_t seed, std::mt19937 & random)
{
	const auto branch = era_bridge::mithril::safeRand(seed, 0, 1);
	if(counter >= 140)
	{
		if(branch == 0)
			return roll(random, 150, 158);
		const auto creature = roll(random, 132, 136);
		return creature == 136 ? 196 : creature;
	}
	const auto & choices = calculatedTypes[counter / 10];
	if(counter < 20 || counter >= 120)
		return choices[branch];
	const auto end = std::find(choices.begin(), choices.end(), -1);
	return choices[roll(random, 0, static_cast<int>(end - choices.begin()) - 1)];
}

inline CreatureID randomCreature(int counter, std::uint32_t seed)
{
	const auto town = era_bridge::mithril::safeRand(seed, 0, 7);
	const auto progress = randomTier(counter);
	const auto native = adventure_services::nativeFaction(FactionID(town));
	return native && native->town ? adventure_services::recruitable(*native->town, progress / 2, randomUpgrade(counter)) : CreatureID::NONE;
}

inline bool spawn(CGameHandler & handler, const CBattleInfoCallback & battle, CreatureID creature, int count, int center, std::uint32_t seed)
{
	if(!creature.hasValue())
		return false;
	const auto side = BattleSide::DEFENDER;
	const bool wide = creature.toCreature()->isDoubleWide();
	const auto accessible = battle.getAccessibility();
	std::vector<BattleHex> candidates;
	for(int offset = 0; offset < 8; ++offset)
	{
		const BattleHex hex(center + offset);
		if(hex.isAvailable() && accessible.accessible(hex, wide, side))
			candidates.push_back(hex);
	}
	if(candidates.empty())
		return false;
	battle::UnitInfo info;
	info.id = battle.battleNextUnitId();
	info.type = creature;
	info.side = side;
	info.position = candidates[era_bridge::mithril::safeRand(seed, 0, static_cast<int>(candidates.size()) - 1)];
	info.count = count;
	info.summoned = false;
	BattleUnitsChanged added;
	added.battleID = battle.getBattle()->getBattleID();
	added.changedStacks.emplace_back(info.id, UnitChanges::EOperation::ADD);
	auto & unitData = added.changedStacks.back().data;
	info.save(unitData);
	unitData["instantAppearance"].Bool() = true;
	handler.sendAndApply(added);

	Bonus marker;
	marker.type = BonusType::ERA_SOURCE_UNOWNED_STACK;
	marker.val = 1;
	marker.hidden = true;
	marker.duration = BonusDuration::ONE_BATTLE;
	marker.source = BonusSource::OTHER;
	SetStackEffect marked;
	marked.battleID = added.battleID;
	marked.toAdd.emplace_back(info.id, std::vector<Bonus>{marker});
	handler.sendAndApply(marked);
	return true;
}

inline std::shared_ptr<CBattleQuery> battleQuery(CGameHandler & handler, const CBattleInfoCallback & battle)
{
	for(const auto & query : handler.queries->allQueries())
		if(auto match = std::dynamic_pointer_cast<CBattleQuery>(query); match && match->battleID == battle.getBattle()->getBattleID())
			return match;
	return {};
}

inline void afterTactics(CGameHandler & handler, const CBattleInfoCallback & battle)
{
	if(!applies(handler.gameInfo(), battle) || !adventure_services::human(handler.gameInfo(), battle.sideToPlayer(BattleSide::ATTACKER)))
		return;
	const auto query = battleQuery(handler, battle);
	if(!query || query->karma.roll <= 0 || query->karma.spawned)
		return;
	auto & plan = query->karma;
	plan.spawned = true;
	std::mt19937 random(plan.seed);
	const auto shape = formation(plan.roll);
	const auto calculated = plan.roll >= 8 ? adventure_services::sourceCreature(calculatedCreature(plan.counter, plan.seed, random)) : CreatureID::NONE;
	for(int index = 0; index < shape.stacks; ++index)
	{
		const auto center = shape.center + shape.stride * index;
		const auto seed = plan.roll >= 8 ? plan.seed : randomStackSeed(plan.seed, center, shape.stride, index);
		const auto creature = plan.roll >= 8 ? calculated : randomCreature(plan.counter, seed);
		spawn(handler, battle, creature, plan.counter * shape.multiplier, center, seed);
	}
}

inline void finish(CGameHandler & handler, const CBattleInfoCallback & battle, const BattleResult & result)
{
	const auto * hero = battle.battleGetFightingHero(BattleSide::ATTACKER);
	const auto & world = handler.gameInfo();
	if(!hero || !era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::KarmicBattles))
		return;
	const auto previous = state(world)[key(*hero)].Integer();
	if(result.winner != BattleSide::ATTACKER && result.result == EBattleResult::NORMAL)
	{
		if(previous > 1)
			setCounter(handler, *hero, 1);
	}
	else if(result.winner == BattleSide::ATTACKER && applies(world, battle) && !adventure_services::human(world, hero->getOwner()))
		handler.giveExperience(hero, aiExperience(static_cast<int>(std::max<int64_t>(1, previous))));
}
}
