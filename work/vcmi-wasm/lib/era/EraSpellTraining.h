#pragma once

#include "../../include/vcmi/spells/Spell.h"
#include "EraAdvancedClassesHero.h"
#include "EraSpellTrainingRules.h"

namespace era_compat::spell_training
{
inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::SpellTraining);
}

inline bool supported(const spells::Spell & spell)
{
	const int id = spell.getId().getNum();
	return spell.getJsonKey().starts_with("core:") && spell.isCombat() && (damageSpell(id) || !milestones(id).empty());
}

inline std::string spellKey(int spell)
{
	return std::to_string(sharedSpell(spell));
}

inline const JsonNode & record(const CGHeroInstance & hero, int spell)
{
	return advanced_classes::state(*hero.cb)[advanced_classes::heroKey(hero)]["spellTraining"][spellKey(spell)];
}

inline int level(const CGHeroInstance & hero, int spell)
{
	const auto & progress = record(hero, spell);
	return damageSpell(spell) ? std::clamp<int>(progress["level"].Integer(), 0, maxProgress)
							  : castLevel(spell, std::clamp<int>(progress["progress"].Integer(), 0, maxProgress));
}

inline int trainingBonus(const CGHeroInstance & hero, int spell)
{
	const int rank = level(hero, spell);
	if(const int value = rawBonus(spell, rank))
		return value;
	if(spell == 56)
		return rank * 5;
	return rank;
}

inline std::string description(const CGHeroInstance & hero, const spells::Spell & spell)
{
	if(!enabled(*hero.cb) || !supported(spell))
		return {};
	const int id = spell.getId().getNum();
	MetaString text;
	text.appendTextID(damageSpell(id) ? "tum-era.spellTraining.damage" : "tum-era.spellTraining.effect");
	text.replaceNumber(record(hero, id)["casts"].Integer());
	text.replaceNumber(trainingBonus(hero, id));
	return "\n\n" + text.toString();
}
}
