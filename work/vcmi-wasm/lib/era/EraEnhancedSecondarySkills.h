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

inline int pathfindingSpeed(int lowestSpeed, int rank)
{
	return rank > 0 && lowestSpeed < 8 ? 5 + std::min(rank, 3) : lowestSpeed;
}

inline int estatesGold(int rank, int heroLevel)
{
	return std::clamp(rank, 0, 3) * 5 * heroLevel;
}

inline int scholarChance(int rank)
{
	return rank > 0 ? 30 + std::min(rank, 3) * 10 : 0;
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
	else if(skill == SecondarySkill::NAVIGATION && enabled(world, WogOption::EnhancedNavigation))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedNavigation");
		text.replaceNumber(rank);
		text.replaceNumber(rank);
	}
	else if(skill == SecondarySkill::PATHFINDING && enabled(world, WogOption::EnhancedPathfinding))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedPathfinding");
		text.replaceNumber(pathfindingSpeed(0, rank));
	}
	else if(skill == SecondarySkill::ESTATES && enabled(world, WogOption::EnhancedEstates))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedEstates");
		text.replaceNumber(rank * 5);
		text.replaceNumber(rank);
	}
	else if(skill == SecondarySkill::SCHOLAR && enabled(world, WogOption::EnhancedScholar))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedScholar");
		text.replaceNumber(scholarChance(rank));
		text.replaceNumber(rank + 1);
	}
	else if(skill == SecondarySkill::LUCK && enabled(world, WogOption::EnhancedLuck))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedLuck");
		text.replaceNumber(rank);
		text.replaceNumber(rank * 10);
	}
	else if(skill == SecondarySkill::MYSTICISM && enabled(world, WogOption::EnhancedMysticism))
	{
		text.appendRawString(original + "\n");
		text.appendTextID("tum-era.skill.enhancedMysticism");
		text.replaceNumber(10 + rank * 10);
	}
	else
		return original;
	return text.toString();
}
}
