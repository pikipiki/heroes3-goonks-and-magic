#pragma once

#include "EraAdvancedCombatModifiers.h"

namespace era_compat::advanced_artifacts
{
inline void refresh(CGHeroInstance & hero)
{
	if(!hero.cb || !advanced_classes::enabled(*hero.cb))
		return;
	const BonusSourceID source{BonusCustomSource(0x41434d41)};
	hero.removeBonuses(Selector::source(BonusSource::OTHER, source));
	const auto equipped = advanced_critical::worn(hero, true);
	const auto add = [&](BonusType type, int magnitude, BonusSubtypeID subtype = {}, BonusValueType valueType = BonusValueType::ADDITIVE_VALUE)
	{
		auto bonus = std::make_shared<Bonus>(BonusDuration::PERMANENT, type, BonusSource::OTHER, magnitude, source, subtype, valueType);
		bonus->description.appendTextID("tum-era.advancedClasses.artifactSetBonus");
		hero.addNewBonus(bonus);
	};
	const auto stats = primary(equipped);
	const int classBonus = 3
						 * ((advanced_critical::classSetPieces(hero, 0) == 3) + (advanced_critical::classSetPieces(hero, 1) == 3)
							+ (advanced_critical::classSetPieces(hero, 2) == 3));
	for(std::size_t attribute = 0; attribute < stats.size(); ++attribute)
		if(const int total = stats[attribute] + classBonus)
			add(BonusType::PRIMARY_SKILL, total, BonusSubtypeID(PrimarySkill(attribute)));
	if(const auto pieces = equippedPieces(angelicAlliance, equipped); pieces >= 5)
	{
		add(BonusType::MORALE, 1);
		add(BonusType::STACKS_SPEED, pieces == 6 ? 2 : 1);
		add(BonusType::STACK_HEALTH, pieces == 6 ? 15 : 5, {}, BonusValueType::PERCENT_TO_BASE);
	}
	if(equippedPieces(battleMageWarDress, equipped) == 5)
		add(BonusType::STACK_HEALTH, 5);
	if(equippedPieces(priestOfLight, equipped) >= 5)
		add(BonusType::SPECIFIC_SPELL_DAMAGE, 50, BonusSubtypeID(SpellID(SpellID::RESURRECTION)));
	if(equippedPieces(priestOfDarkness, equipped) >= 5)
		add(BonusType::SPECIFIC_SPELL_DAMAGE, 50, BonusSubtypeID(SpellID(SpellID::ANIMATE_DEAD)));
	if(auto * commander = hero.getCommander())
		commander->refreshAdvancedStats();
}
}
