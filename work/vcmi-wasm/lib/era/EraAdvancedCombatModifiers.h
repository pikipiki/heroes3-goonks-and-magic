#pragma once

#include "../modding/IdentifierStorage.h"
#include "../modding/ModScope.h"
#include "EraAdvancedClassesHero.h"
#include "EraAdvancedCriticalRules.h"

namespace era_compat::advanced_critical
{
inline auto worn(const CGHeroInstance & hero, bool includeCombinedParts)
{
	return [&hero, includeCombinedParts](int id)
	{
		return hero.getArtPos(ArtifactID(id), true, includeCombinedParts) != ArtifactPosition::PRE_FIRST;
	};
}

inline constexpr std::array classSets{
	std::array{161, 162, 169},
	std::array{163, 168, 165},
	std::array{164, 166, 167},
};

inline ArtifactID classArtifact(int sourceId)
{
	const auto key = "tum-era:acmClassArtifact" + std::to_string(sourceId);
	return ArtifactID(LIBRARY->identifiers()->getIdentifier(ModScope::scopeGame(), "artifact", key, true).value_or(ArtifactID::NONE));
}

inline bool wearsClassArtifact(const CGHeroInstance & hero, int sourceId)
{
	const auto artifact = classArtifact(sourceId);
	return artifact.hasValue() && hero.hasArt(artifact, true, false);
}

inline int classSetPieces(const CGHeroInstance & hero, std::size_t set)
{
	return advanced_artifacts::equippedPieces(
		classSets.at(set),
		[&hero](int piece)
		{
			return wearsClassArtifact(hero, piece);
		}
	);
}

inline int spellDamage(const CGHeroInstance & hero, int spell)
{
	using namespace advanced_classes;
	const auto equipped = worn(hero, false);
	const auto & progress = state(*hero.cb)[heroKey(hero)];
	const auto points = classPoints(hero);
	const bool channeling = chosenClass(hero) == Mage && classRank(points, Mage) == grandmaster
						 && static_cast<int64_t>(hero.mana) * 100 >= static_cast<int64_t>(hero.manaLimit()) * 95;
	const int victories = equipped(139) ? std::clamp<int>(progress["magiVictories"].Integer(), 0, hero.level) : 0;
	return advanced_artifacts::spellSetDamage(spell, worn(hero, true)) + advanced_artifacts::spellArtifactDamage(spell, equipped) + victories / 3
		 + (channeling ? 15 : 0);
}

inline Critical spellCritical(const CGHeroInstance & hero, const CGHeroInstance * opponent, int spell)
{
	using advanced_classes::skillRank;
	Critical total;
	total.add(wisdom.at(skillRank(hero, SecondarySkill::WISDOM)));
	total.add(mysticism.at(skillRank(hero, SecondarySkill::MYSTICISM)));
	total.add(scholar.at(skillRank(hero, SecondarySkill::SCHOLAR)));
	total.add(intelligence.at(skillRank(hero, SecondarySkill::INTELLIGENCE)));
	total.add(sorcery.at(skillRank(hero, SecondarySkill::SORCERY)));
	total.add(spellArtifacts(worn(hero, false)));
	if(classSetPieces(hero, 1) == 3)
		total.chance += advanced_classes::state(*hero.cb)[advanced_classes::heroKey(hero)]["classSetVictories"]["mage"].Integer() / 2;

	if(opponent)
	{
		const int pieces = advanced_artifacts::equippedPieces(advanced_artifacts::resistance, worn(*opponent, true));
		total.chance -= 5 * pieces;
		total.damage -= 5 * pieces + (pieces == 3 ? 5 : 0);
		total.damage -= resistancePenalty.at(skillRank(*opponent, SecondarySkill::RESISTANCE));
	}
	if(spell >= 24 && spell <= 26)
		total.damage -= 25;
	return total;
}

inline Critical physicalCritical(const CGHeroInstance & hero)
{
	using namespace advanced_classes;
	Critical total{.chance = 0, .damage = 120};
	if(const auto rank = classRank(classPoints(hero), chosenClass(hero) & Warrior); rank >= master)
		total.chance += rank == grandmaster ? 20 : 10;
	total.add(physicalArtifacts(worn(hero, false)));
	if(classSetPieces(hero, 0) == 3)
	{
		const int earned = state(*hero.cb)[heroKey(hero)]["classSetVictories"]["warrior"].Integer() / 3;
		total.chance += earned;
		total.damage += earned;
	}
	return total;
}
}
