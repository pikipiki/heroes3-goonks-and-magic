#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/battle/Unit.h"
#include "../../lib/entities/hero/CHeroClass.h"
#include "../../lib/era/EraAdvancedCombatModifiers.h"
#include "../../lib/era/EraAdvancedCommanderClassState.h"
#include "../../lib/era/EraSpellTraining.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/SetStackEffect.h"
#include "../../lib/spells/ISpellMechanics.h"
#include "../CGameHandler.h"
#include <tuple>

namespace era_compat::spell_training
{
inline void closeBattleTraining(CGameHandler & handler, const CGHeroInstance * hero, bool replay = false)
{
	if(!hero || !enabled(handler.gameInfo()))
		return;
	const auto key = advanced_classes::heroKey(*hero);
	if(advanced_classes::state(handler.gameInfo())[key]["spellTrainingBeforeBattle"].isNull())
		return;
	EraGameplayChange change;
	change.system = "advancedClasses";
	change.state = advanced_classes::state(handler.gameInfo());
	auto & record = change.state[key];
	if(replay)
		record["spellTraining"] = record["spellTrainingBeforeBattle"];
	record.Struct().erase("spellTrainingBeforeBattle");
	record.Struct().erase("trainingBudgetUsed");
	handler.sendAndApply(change);
}

inline std::pair<int, int> allowance(const CGHeroInstance & hero)
{
	using namespace advanced_classes;
	const int chosen = chosenClass(hero);
	const auto points = classPoints(hero);
	const int scholar = skillRank(hero, SecondarySkill::SCHOLAR);
	const bool nativeMage = hero.getHeroClass()->isMagicHero();
	const bool adventurer = chosen == Adventurer || chosen == Hunter || chosen == Druid;
	const bool ringOfMagi = hero.hasArt(ArtifactID(139), true, false);
	const bool ring = ringOfMagi || hero.hasArt(ArtifactID(77), true, false);
	const bool collar = ringOfMagi || hero.hasArt(ArtifactID(76), true, false);
	constexpr std::array schools{SecondarySkill::FIRE_MAGIC, SecondarySkill::AIR_MAGIC, SecondarySkill::WATER_MAGIC, SecondarySkill::EARTH_MAGIC};
	const bool school = std::any_of(
		schools.begin(),
		schools.end(),
		[&hero](auto skill)
		{
			return hero.getSecSkillLevel(skill) >= 2;
		}
	);

	const int chance = (adventurer ? 25 : nativeMage ? 40 : 10) + points[1] + (scholar ? 25 : 0) + (ring ? 15 : 0) - (school ? 0 : 25);
	const int upgrades = (nativeMage && !adventurer ? 1 : 0) + (scholar > 0) + (scholar >= expert) + (scholar == grandmaster) + collar
					   + (chosen == Druid || chosen == BattleMage) + (chosen == Mage && classRank(points, chosen) == grandmaster);
	return {upgrades, std::clamp(chance, 0, 100)};
}

struct DamageWitness
{
	std::vector<std::tuple<uint32_t, int, int64_t>> targets;
};

inline DamageWitness watchTargets(const CBattleInfoCallback & battle, BattleSide side, const spells::Spell & spell)
{
	DamageWitness witness;
	if(!supported(spell) || !damageSpell(spell.getId().getNum()))
		return witness;
	for(const auto * unit : battle.battleGetUnitsIf(
			[side](const battle::Unit * unit)
			{
				return unit->unitSide() != side && unit->alive() && !unit->isGhost();
			}
		))
		witness.targets.emplace_back(unit->unitId(), unit->creatureLevel(), unit->getAvailableHealth());
	return witness;
}

inline bool damageQualifies(const CBattleInfoCallback & battle, const spells::Spell & spell, const DamageWitness & witness)
{
	int hit = 0;
	const int requiredTier = spell.getLevel() >= 4 ? spell.getLevel() - 2 : 1;
	for(const auto & [unit, tier, health] : witness.targets)
	{
		const auto * after = battle.battleGetUnitByID(unit);
		const bool dead = !after || !after->alive();
		if(dead && tier >= requiredTier)
			return true;
		if(dead || after->getAvailableHealth() < health)
			++hit;
	}
	const int id = spell.getId().getNum();
	return hit > 1 || (hit > 0 && (id == 19 || id == 24 || id == 25 || id == 26));
}

inline void
applyElementalImpact(CGameHandler & handler, const CBattleInfoCallback & battle, const CGHeroInstance & hero, int spell, const DamageWitness & witness)
{
	using namespace advanced_classes;
	const bool ice = spell == 16 || spell == 20;
	const bool earth = spell == 18 || spell == 23;
	if(!ice && !earth)
		return;
	const auto rank = skillRank(hero, ice ? SecondarySkill::WATER_MAGIC : SecondarySkill::EARTH_MAGIC);
	if(rank < master)
		return;
	const int strength = rank == grandmaster ? 2 : 1;
	SetStackEffect change;
	change.battleID = battle.getBattle()->getBattleID();
	for(const auto & [unit, tier, health] : witness.targets)
	{
		const auto * stack = battle.battleGetStackByID(unit, false);
		if(!stack || !stack->alive() || stack->getAvailableHealth() >= health)
			continue;
		const int loss = ice ? std::clamp(static_cast<int>(stack->getMovementRange()) - 3, 0, strength) : std::clamp(stack->getDefense(false), 0, 2 * strength);
		if(!loss)
			continue;
		const auto type = ice ? BonusType::STACKS_SPEED : BonusType::PRIMARY_SKILL;
		const auto subtype = ice ? BonusSubtypeID() : BonusSubtypeID(PrimarySkill::DEFENSE);
		const Bonus effect(BonusDuration::ONE_BATTLE, type, BonusSource::OTHER, -loss, BonusSourceID(), subtype);
		change.toAdd.emplace_back(unit, std::vector<Bonus>{effect});
	}
	if(!change.toAdd.empty())
		handler.sendAndApply(change);
}

inline void
applyCastPower(CGameHandler & handler, const CGHeroInstance & hero, const spells::Spell & spell, const spells::Mechanics & mechanics, spells::BattleCast & cast)
{
	using namespace advanced_classes;
	const int wisdom = skillRank(hero, SecondarySkill::WISDOM);
	const int id = spell.getId().getNum();
	const bool trained = spell_training::enabled(*hero.cb) && supported(spell);
	const bool advanced = advanced_classes::enabled(*hero.cb) && spell.getJsonKey().starts_with("core:");
	if(wisdom < master && !trained && !advanced)
		return;

	if(spell.isDamage() && id >= 15 && id <= 26)
	{
		int percent = trained ? trainingBonus(hero, id) : 0;
		if(advanced)
			percent += advanced_critical::spellDamage(hero, id);
		const auto & battle = *cast.getBattle();
		const auto * opponent = battle.battleGetFightingHero(battle.otherSide(battle.playerToSide(hero.getOwner())));
		auto critical = advanced ? advanced_critical::spellCritical(hero, opponent, id) : advanced_critical::Critical{};
		if(advanced)
		{
			using namespace advanced_commander;
			const auto selected = role(hero);
			const auto * commander = hero.getCommander();
			if(commander && commander->alive && mastered(selected, commander->getLevel(), advanced_commander::record(hero)["kills"].Integer()))
				critical.chance += selected == Role::Caster ? 15 : selected == Role::Archmage ? 10 : 0;
		}
		const bool criticalHit = critical.chance > 0 && handler.getRandomGenerator().nextInt(99) < critical.chance;
		if(percent != 0 || criticalHit)
		{
			int64_t value = mechanics.getEffectValue() * (100 + percent) / 100;
			if(criticalHit)
				value = value * critical.damage / 100;
			cast.setEffectValue(value);
		}
		return;
	}

	const int raw = trained ? rawBonus(id, level(hero, id)) : 0;
	const int power = spell.isDamage() ? 0 : wisdomPower(wisdom);
	if(id == 11 || id == 13)
		cast.setEffectPower(mechanics.getEffectPower() + power);
	else if(raw || power)
	{
		cast.setEffectPower(mechanics.getEffectPower() + power);
		cast.setEffectValue(mechanics.getEffectValue() + static_cast<int64_t>(power) * spell.getBasePower() + raw);
	}
}

inline void
recordCast(CGameHandler & handler, const CBattleInfoCallback & battle, const CGHeroInstance & hero, const spells::Spell & spell, const DamageWitness & witness)
{
	if(!enabled(handler.gameInfo()) || !supported(spell))
		return;

	const int id = spell.getId().getNum();
	const bool damage = damageSpell(id);
	EraGameplayChange change;
	change.system = "advancedClasses";
	change.state = advanced_classes::state(handler.gameInfo());
	auto & heroState = change.state[advanced_classes::heroKey(hero)];
	if(heroState["spellTrainingBeforeBattle"].isNull())
	{
		const auto previous = heroState["spellTraining"];
		auto & checkpoint = heroState["spellTrainingBeforeBattle"];
		checkpoint.Struct();
		if(!previous.isNull())
			checkpoint = previous;
	}
	auto & row = heroState["spellTraining"][spellKey(id)];
	const auto [budget, chance] = allowance(hero);
	const int used = heroState["trainingBudgetUsed"].Integer();
	const auto * player = handler.gameInfo().getPlayerState(hero.getOwner(), false);
	heroState["class"].Integer() = advanced_classes::chosenClass(hero);
	row["casts"].Integer() = std::min<int64_t>(row["casts"].Integer() + 1, maxProgress);
	auto & random = handler.getRandomGenerator();
	if(player && used < budget && random.nextInt(99) < chance)
	{
		if(damage)
		{
			const int current = row["level"].Integer();
			const bool magiRing = hero.hasArt(ArtifactID(139), true, false);
			const int cap = static_cast<int>(hero.level) + ((magiRing || hero.hasArt(ArtifactID(78), true, false)) ? 5 : 0);
			if(damageQualifies(battle, spell, witness) && random.nextInt(99) < damageLevelChance(cap, current))
			{
				row["level"].Integer() = std::min(current + (magiRing ? 2 : 1), maxProgress);
				heroState["trainingBudgetUsed"].Integer() = used + 1;
			}
		}
		else
		{
			const int previous = row["progress"].Integer();
			const int next = std::min(previous + 1, maxProgress);
			row["progress"].Integer() = next;
			if(castLevel(id, next) > castLevel(id, previous))
				heroState["trainingBudgetUsed"].Integer() = used + 1;
		}
	}
	handler.sendAndApply(change);
}
}
