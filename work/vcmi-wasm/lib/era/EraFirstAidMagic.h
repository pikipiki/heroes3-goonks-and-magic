#pragma once

#include "EraWarMachineUpgradeModel.h"

namespace era_compat::first_aid_magic
{
inline bool enabled(const IGameInfoCallback & world)
{
	return map_rules::state(world)["rules"]["190"].Bool();
}

inline bool specialist(const CGHeroInstance & hero)
{
	const auto * tent = CreatureID(CreatureID::FIRST_AID_TENT).toCreature();
	const auto heal = tent->getFirstBonus(Selector::type()(BonusType::HEALER));
	return heal && hero.hasBonus(Selector::typeSubtype(BonusType::SPECIFIC_SPELL_POWER, heal->subtype)
		.And(Selector::sourceTypeSel(BonusSource::HERO_SPECIAL)));
}

inline int rank(const CGHeroInstance * hero)
{
	if(!hero)
		return 0;
	const auto & world = *static_cast<const CArtifactSet &>(*hero).getCallback();
	return enabled(world) ? hero->getSecSkillLevel(SecondarySkill::FIRST_AID) : 0;
}

inline int extraTents(const IGameInfoCallback & world, const CGHeroInstance & hero)
{
	if(!rank(&hero) || !war_machine_upgrades::activeInBattle(world, hero, ArtifactID::FIRST_AID_TENT))
		return 0;
	const int base = map_rules::state(world)["rules"]["55"].Bool() ? 1 : static_cast<int>(hero.level) / 4 + 1;
	return specialist(hero) ? 2 * base : base;
}
}
