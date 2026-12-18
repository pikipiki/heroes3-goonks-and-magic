#pragma once

#include "EraWogOptions.h"
#include "../StartInfo.h"
#include "../bonuses/Bonus.h"
#include "../callback/IGameInfoCallback.h"
#include "../texts/MetaString.h"

namespace era_bridge::enhanced_skills
{
inline bool enabled(const IGameInfoCallback & world, WogOption option)
{
	const auto * start = world.getStartInfo();
	return start && start->mode != EStartMode::CAMPAIGN && wogOptionEnabled(world, option, false);
}

inline int spellDamage(int rank)
{
	return std::clamp(rank, 0, 3) * 10;
}

inline int armor(int rank)
{
	return rank > 0 ? 5 + std::min(rank, 3) * 5 : 0;
}

inline int learningExperience(int rank)
{
	return std::clamp(rank, 0, 3) * 100;
}

inline void apply(const IGameInfoCallback & world, SecondarySkill skill, int rank, Bonus & bonus)
{
	if(skill == SecondarySkill::SORCERY && bonus.type == BonusType::SPELL_DAMAGE && enabled(world, WogOption::EnhancedSorcery))
		bonus.val = spellDamage(rank);
	if(skill == SecondarySkill::ARMORER && bonus.type == BonusType::GENERAL_DAMAGE_REDUCTION && enabled(world, WogOption::EnhancedArmorer))
		bonus.val = armor(rank);
}

inline std::string description(const IGameInfoCallback & world, SecondarySkill skill, int rank, const std::string & original)
{
	MetaString text;
	if(skill == SecondarySkill::SORCERY && enabled(world, WogOption::EnhancedSorcery))
	{
		text.appendTextID("tum-era.skill.enhancedSorcery");
		text.replaceNumber(spellDamage(rank));
	}
	else if(skill == SecondarySkill::ARMORER && enabled(world, WogOption::EnhancedArmorer))
	{
		text.appendTextID("tum-era.skill.enhancedArmorer");
		text.replaceNumber(armor(rank));
	}
	else if(skill == SecondarySkill::LEARNING && enabled(world, WogOption::EnhancedLearning))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedLearning");
		text.replaceNumber(learningExperience(rank));
	}
	else
		return original;
	return text.toString();
}
}
