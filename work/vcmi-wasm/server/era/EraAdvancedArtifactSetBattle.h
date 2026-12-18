#pragma once

#include "../../lib/era/EraAdvancedArtifactSetBonuses.h"
#include "../../lib/networkPacks/SetStackEffect.h"
#include "../../lib/spells/ISpellMechanics.h"
#include "../CGameHandler.h"

namespace era_compat::advanced_artifacts
{
inline std::vector<const CStack *> armyStacks(const CBattleInfoCallback & battle, BattleSide side)
{
	return battle.battleGetStacksIf(
		[side](const auto * unit)
		{
			return unit->alive() && unit->unitSide() == side && !unit->isTurret() && !unit->creatureId().toCreature()->warMachine.hasValue();
		}
	);
}

inline void
openingCast(CGameHandler & handler, const CBattleInfoCallback & battle, const CGHeroInstance & hero, SpellID spell, const std::vector<const CStack *> & targets)
{
	const auto * type = spell.toSpell();
	for(const auto * stack : targets)
	{
		spells::BattleCast cast(&battle, &hero, spells::Mode::PASSIVE, type);
		cast.setSpellLevel(1);
		cast.setEffectPower(1);
		cast.setEffectDuration(spell == SpellID(71) ? 2 : 50);
		spells::Target target;
		target.emplace_back(stack);
		cast.castIfPossible(handler.spellcastEnvironment(), target);
	}
}

inline void applyOpening(CGameHandler & handler, const CBattleInfoCallback & battle, const CGHeroInstance & hero, BattleSide side)
{
	if(!advanced_classes::enabled(*hero.cb))
		return;
	const auto equipped = advanced_critical::worn(hero, true);
	const auto owned = armyStacks(battle, side);
	const auto opposing = armyStacks(battle, battle.otherSide(side));
	const int champions = equippedPieces(championsHonor, equipped);
	const int adventurers = equippedPieces(adventurersFidelity, equipped);
	const int moralePenalty = (champions >= 3) + (adventurers >= 2);
	const int luckPenalty = (champions >= 2) + (adventurers >= 3);
	const int quicksand =
		advanced_critical::wearsClassArtifact(hero, 164) + advanced_critical::wearsClassArtifact(hero, 168) + advanced_critical::wearsClassArtifact(hero, 169);
	if((moralePenalty || luckPenalty || quicksand) && !opposing.empty())
	{
		SetStackEffect penalty;
		penalty.battleID = battle.getBattle()->getBattleID();
		std::vector<Bonus> effects;
		if(moralePenalty)
			effects.emplace_back(BonusDuration::ONE_BATTLE, BonusType::MORALE, BonusSource::OTHER, -moralePenalty, BonusSourceID());
		if(luckPenalty)
			effects.emplace_back(BonusDuration::ONE_BATTLE, BonusType::LUCK, BonusSource::OTHER, -luckPenalty, BonusSourceID());
		for(const auto * stack : opposing)
		{
			auto stackEffects = effects;
			const int speedPenalty = std::clamp(static_cast<int>(stack->getMovementRange()) - 3, 0, quicksand);
			if(speedPenalty)
				stackEffects.emplace_back(BonusDuration::ONE_BATTLE, BonusType::STACKS_SPEED, BonusSource::OTHER, -speedPenalty, BonusSourceID());
			if(!stackEffects.empty())
				penalty.toAdd.emplace_back(stack->unitId(), std::move(stackEffects));
		}
		handler.sendAndApply(penalty);
	}
	if(equippedPieces(priestOfLight, equipped) == 6)
		openingCast(handler, battle, hero, SpellID::BLESS, owned);
	if(equippedPieces(priestOfDarkness, equipped) == 6)
		openingCast(handler, battle, hero, SpellID::CURSE, opposing);
	if(equippedPieces(venom, equipped) == 4)
		openingCast(handler, battle, hero, SpellID(71), opposing);
	if(equippedPieces(resistance, equipped) == 3)
	{
		openingCast(handler, battle, hero, SpellID(handler.getRandomGenerator().nextInt(30, 33)), owned);
		openingCast(handler, battle, hero, SpellID::MAGIC_MIRROR, owned);
	}
	if(equippedPieces(pegasusHarness, equipped) == 3 && !owned.empty())
	{
		const auto slowest = *std::ranges::min_element(
			owned,
			{},
			[](const auto * unit)
			{
				return unit->getMovementRange();
			}
		);
		SetStackEffect speed;
		speed.battleID = battle.getBattle()->getBattleID();
		speed.toAdd.emplace_back(
			slowest->unitId(), std::vector<Bonus>{Bonus(BonusDuration::ONE_BATTLE, BonusType::STACKS_SPEED, BonusSource::OTHER, 5, BonusSourceID())}
		);
		handler.sendAndApply(speed);
	}
}
}
