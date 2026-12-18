#pragma once

#include "../../lib/CStack.h"
#include "../../lib/era/EraAdvancedCombatModifiers.h"
#include "../../lib/era/EraAdvancedCommanderClassState.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"

namespace era_compat::advanced_critical
{
inline int extraAttacks(CGameHandler & handler, const CGHeroInstance & hero, const CStack & stack, bool ranged)
{
	using namespace advanced_commander;
	if(!advanced_classes::enabled(handler.gameInfo()) || stack.creatureId().toCreature()->warMachine.hasValue())
		return 0;
	auto & random = handler.getRandomGenerator();
	int attacks = advanced_artifacts::equippedPieces(advanced_artifacts::archdevilsSuite, worn(hero, true)) == 5 && random.nextInt(3) == 0;
	const auto * commander = hero.getCommander();
	if(stack.unitSlot() != SlotID::COMMANDER_SLOT_PLACEHOLDER || !commander)
		return attacks;
	const auto selected = role(hero);
	const int kills = record(hero)["kills"].Integer();
	const bool mastery = mastered(selected, commander->getLevel(), kills);
	if(mastery && ((selected == Role::Fighter && !ranged) || (selected == Role::Ranger && ranged)))
		attacks += random.nextInt(2) == 0;
	if(selected == Role::Dragonslayer || selected == Role::Paladin)
		attacks += random.nextInt(3) == 0;
	if(mastery && (selected == Role::Scout || selected == Role::Lancer))
		++attacks;
	if(selected == Role::Prospector)
		attacks += mastery ? 2 : 1;
	return attacks;
}

inline int64_t commanderStrike(const CGHeroInstance & hero, const battle::Unit & target, const BattleAttack & attack, int distance, int64_t damage)
{
	using namespace advanced_commander;
	const auto selected = role(hero);
	const int kills = record(hero)["kills"].Integer();
	switch(selected)
	{
		case Role::Dragonslayer:
			return target.creatureLevel() >= 7 ? damage * (110 + 2 * kills) / 100 : damage;
		case Role::Sniper:
			return damage
				 + static_cast<int64_t>(target.getCount()) * target.getMaxHealth() * std::min(50, kills / 7 + 7) / (target.getMaxHealth() > 5000 ? 200 : 100);
		case Role::Retaliator:
			return attack.counter() ? damage * (105 + kills) / 100 : damage;
		case Role::Paladin:
			return target.hasBonusOfType(BonusType::UNDEAD) ? damage * (110 + 2 * kills) / 100 : damage;
		case Role::Lancer:
			return damage * (100 + distance * std::min(5, 1 + kills / 50)) / 100;
		default:
			return damage;
	}
}

inline void rewardVictory(CGameHandler & handler, const CGHeroInstance & hero)
{
	if(!advanced_classes::enabled(handler.gameInfo()))
		return;
	const auto equipped = worn(hero, false);
	if(equipped(139))
	{
		EraGameplayChange change;
		change.system = "advancedClasses";
		change.state = advanced_classes::state(handler.gameInfo());
		auto & victories = change.state[advanced_classes::heroKey(hero)]["magiVictories"];
		if(victories.Integer() < hero.level)
		{
			victories.Integer() += 1;
			handler.sendAndApply(change);
		}
	}
	if(equipped(140))
	{
		auto & random = handler.getRandomGenerator();
		const int resource = random.nextInt(6);
		const int tier = hero.level / 10 + 1;
		const int amount = resource == 6 ? tier * 500 + 1000 + random.nextInt(1500) : tier + random.nextInt(3);
		handler.giveResource(hero.getOwner(), GameResID(resource), amount);
	}
}

inline int64_t
applyPhysical(CGameHandler & handler, const CGHeroInstance & hero, const battle::Unit & attacker, const CStack & target, bool ranged, int64_t damage)
{
	if(damage <= 0 || !advanced_classes::enabled(*hero.cb))
		return damage;
	using namespace advanced_classes;
	const auto equipped = worn(hero, false);
	const int archdevil = advanced_artifacts::equippedPieces(advanced_artifacts::archdevilsSuite, worn(hero, true));
	damage += (archdevil >= 3 ? 50 : 0) + (archdevil >= 4 ? 100 : 0);
	if(chosenClass(hero) == Adventurer && classRank(classPoints(hero), Adventurer) == grandmaster)
		damage += attacker.getCount();
	if(ranged)
		return damage + (equipped(60) ? 4 * hero.level : 0);
	if(equipped(8) && !target.hasBonusOfType(BonusType::UNDEAD) && !target.hasBonusOfType(BonusType::NON_LIVING))
		damage += 2 * hero.level + 25;
	if(equipped(9) && target.hasBonusOfType(BonusType::UNDEAD))
		damage += 2 * hero.level + 30;
	const auto critical = physicalCritical(hero);
	return critical.chance > 0 && handler.getRandomGenerator().nextInt(99) < critical.chance ? damage * critical.damage / 100 : damage;
}
}
