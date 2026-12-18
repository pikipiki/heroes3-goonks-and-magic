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

inline int magicResistance(int rank)
{
	return std::clamp(rank, 0, 3) * 10;
}

inline void apply(const IGameInfoCallback & world, SecondarySkill skill, int rank, Bonus & bonus)
{
	if(skill == SecondarySkill::SORCERY && bonus.type == BonusType::SPELL_DAMAGE && enabled(world, WogOption::EnhancedSorcery))
		bonus.val = spellDamage(rank);
	if(skill == SecondarySkill::ARMORER && bonus.type == BonusType::GENERAL_DAMAGE_REDUCTION && enabled(world, WogOption::EnhancedArmorer))
		bonus.val = armor(rank);
	if(skill == SecondarySkill::RESISTANCE && bonus.type == BonusType::MAGIC_RESISTANCE && enabled(world, WogOption::EnhancedResistance))
		bonus.val = magicResistance(rank);
}

inline std::string description(const IGameInfoCallback & world, SecondarySkill skill, int rank, const std::string & original)
{
	struct Text
	{
		SecondarySkill skill;
		WogOption option;
		const char * id;
		std::optional<int> first;
		std::optional<int> second = std::nullopt;
		bool keepOriginal = true;
	};
	const std::array rows{
		Text{SecondarySkill::SORCERY, WogOption::EnhancedSorcery, "tum-era.skill.enhancedSorcery", spellDamage(rank), std::nullopt, false},
		Text{SecondarySkill::ARMORER, WogOption::EnhancedArmorer, "tum-era.skill.enhancedArmorer", armor(rank), std::nullopt, false},
		Text{SecondarySkill::RESISTANCE, WogOption::EnhancedResistance, "tum-era.skill.enhancedResistance", magicResistance(rank), std::nullopt, false},
		Text{SecondarySkill::LEARNING, WogOption::EnhancedLearning, "tum-era.skill.enhancedLearning", learningExperience(rank)},
		Text{SecondarySkill::NAVIGATION, WogOption::EnhancedNavigation, "tum-era.skill.enhancedNavigation", rank, rank},
		Text{SecondarySkill::PATHFINDING, WogOption::EnhancedPathfinding, "tum-era.skill.enhancedPathfinding", pathfindingSpeed(0, rank)},
		Text{SecondarySkill::ESTATES, WogOption::EnhancedEstates, "tum-era.skill.enhancedEstates", rank * 5, rank},
		Text{SecondarySkill::SCHOLAR, WogOption::EnhancedScholar, "tum-era.skill.enhancedScholar", scholarChance(rank), rank + 1},
		Text{SecondarySkill::LUCK, WogOption::EnhancedLuck, "tum-era.skill.enhancedLuck", rank, rank * 10},
		Text{SecondarySkill::MYSTICISM, WogOption::EnhancedMysticism, "tum-era.skill.enhancedMysticism", 10 + rank * 10},
		Text{SecondarySkill::EAGLE_EYE, WogOption::EnhancedEagleEye, "tum-era.skill.enhancedEagleEye", rank * 10},
		Text{SecondarySkill::SCOUTING, WogOption::EnhancedScouting,
			rank == 2 ? "tum-era.skill.enhancedScoutingAdvanced" : "tum-era.skill.enhancedScouting",
			rank == 2 ? std::nullopt : std::optional<int>(rank == 1 ? 1 : 2)},
	};
	const auto row = std::find_if(rows.begin(), rows.end(), [skill](const Text & value) { return value.skill == skill; });
	if(row == rows.end() || !enabled(world, row->option))
		return original;

	MetaString text;
	if(row->keepOriginal)
		text.appendRawString(original + "\n");
	text.appendTextID(row->id);
	for(const auto number : {row->first, row->second})
		if(number)
			text.replaceNumber(*number);
	return text.toString();
}
}
