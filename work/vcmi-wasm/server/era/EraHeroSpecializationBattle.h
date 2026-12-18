#pragma once

#include "../CGameHandler.h"
#include "../../lib/CStack.h"
#include "../../lib/battle/BattleInfo.h"
#include "../../lib/era/EraHeroSpecializations.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../../lib/spells/ISpellMechanics.h"
#include "EraSecondarySkillBattle.h"

namespace era_compat::hero_specializations
{
inline int startingMana(CGameHandler & handler, const CBattleInfoCallback & battle, BattleSide side)
{
	const auto * state = handler.gameState().getBattle(battle.getBattle()->getBattleID());
	const auto & battleSide = state->getSide(side);
	return battleSide.initialMana + battleSide.additionalMana
		- secondary_skills_battle::withheldMana(handler, battle, side);
}

inline int manaChange(CGameHandler & handler, const CBattleInfoCallback & battle, BattleSide side)
{
	const auto * hero = battle.battleGetFightingHero(side);
	if(!hero)
		return 0;
	const auto * opponent = battle.battleGetFightingHero(battle.otherSide(side));
	const int added = skill(*hero) == SecondarySkill::MYSTICISM ? temporaryMana(*hero) : 0;
	const int removed = opponent && skill(*opponent) == SecondarySkill::RESISTANCE ? temporaryMana(*opponent) : 0;
	return std::max(-startingMana(handler, battle, side), added - removed);
}

inline void applyMana(CGameHandler & handler, const CBattleInfoCallback & battle, bool restore)
{
	for(const auto side : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		const int amount = manaChange(handler, battle, side);
		if(!amount)
			continue;
		const auto * hero = battle.battleGetFightingHero(side);
		const int initial = startingMana(handler, battle, side);
		SetMana change;
		change.hid = hero->id;
		change.mode = ChangeValueMode::ABSOLUTE;
		if(restore && amount > 0)
			change.val = hero->mana <= initial ? hero->mana : std::max(initial, hero->mana - amount);
		else
			change.val = std::max(0, hero->mana + (restore ? -amount : amount));
		if(change.val != hero->mana)
			handler.sendAndApply(change);
	}
}

inline void castOpeningSpell(CGameHandler & handler, const CBattleInfoCallback & battle, const CGHeroInstance & hero)
{
	const auto id = openingSpell(skill(hero));
	if(!id.hasValue() || hero.hasBonusOfType(BonusType::BLOCK_ALL_MAGIC))
		return;
	spells::BattleCast cast(&battle, &hero, spells::Mode::PASSIVE, id.toSpell());
	cast.setSpellLevel(3);
	cast.setEffectDuration(5);
	cast.massive = true;
	cast.smart = true;
	cast.castIfPossible(handler.spellcastEnvironment(), spells::Target());
}

inline bool rollAutomaticSpell(CGameHandler & handler, const CGHeroInstance & hero, AutomaticSpell spell, int & chance)
{
	if(!spell.id.hasValue() || hero.hasBonusOfType(BonusType::BLOCK_ALL_MAGIC))
		return false;
	if(chance <= 0)
		chance = spell.frequency;
	if(handler.getRandomGenerator().nextInt(1, chance) != chance)
	{
		--chance;
		return false;
	}
	chance = spell.frequency;
	return true;
}

inline void castAutomaticSpell(CGameHandler & handler, const CBattleInfoCallback & battle, const CGHeroInstance & hero,
	BattleSide side, AutomaticSpell spell)
{
	const auto * spellType = spell.id.toSpell();
	spells::BattleCast cast(&battle, &hero, spells::Mode::PASSIVE, spellType);
	cast.setEffectPower(3);
	cast.setEffectDuration(3);
	const auto mechanics = spellType->battleMechanics(&cast);
	const auto targetSide = spellType->isPositive() ? side : battle.otherSide(side);
	const auto targets = battle.battleGetStacksIf([&](const CStack * unit)
	{
		if(!unit->alive() || unit->unitSide() != targetSide)
			return false;
		if(targetSide != side && (unit->hasBonusOfType(BonusType::NOT_ACTIVE) || unit->hasBonusOfType(BonusType::HYPNOTIZED)))
			return false;
		spells::Target target;
		target.emplace_back(unit);
		return mechanics->canBeCastAt(target);
	});
	if(!targets.empty())
	{
		spells::Target target;
		target.emplace_back(*RandomGeneratorUtil::nextItem(targets, handler.getRandomGenerator()));
		cast.castIfPossible(handler.spellcastEnvironment(), target);
	}
}
}
