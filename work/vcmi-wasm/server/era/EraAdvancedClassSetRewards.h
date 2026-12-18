#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/era/EraAdvancedCombatModifiers.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"

namespace era_compat::advanced_artifacts
{
inline bool findClassPiece(CGameHandler & handler, const CGHeroInstance & hero, JsonNode & progress, bool hadCommander)
{
	using namespace advanced_classes;
	using namespace advanced_critical;
	const auto * player = handler.gameInfo().getPlayerState(hero.getOwner(), false);
	if(hero.level < 20 || !player || !player->isHuman())
		return false;
	const auto equipped = worn(hero, false);
	const bool allSets = equippedPieces(adventurersFidelity, equipped) == 4;
	constexpr std::array classes{Warrior, Mage, Adventurer};
	const auto currentClass = chosenClass(hero);
	const auto points = classPoints(hero);
	for(std::size_t set = 0; set < classes.size(); ++set)
	{
		const int career = classes[set];
		const int rank = classRank(points, career);
		if(!allSets && (currentClass != career || rank < master))
			continue;
		const int chance = 2 + (rank == grandmaster) + hadCommander + equipped(47);
		if(handler.getRandomGenerator().nextInt(99) >= chance)
			continue;
		for(const int sourceId : classSets[set])
		{
			const auto key = std::to_string(sourceId);
			const auto artifact = classArtifact(sourceId);
			const auto & alreadyFound = std::as_const(progress)[key];
			if(alreadyFound.Bool() || !artifact.hasValue())
				continue;
			if(!handler.giveHeroNewArtifact(&hero, artifact, ArtifactPosition::FIRST_AVAILABLE))
				return false;
			progress[key].Bool() = true;
			InfoWindow notice;
			notice.player = hero.getOwner();
			notice.text.appendTextID("tum-era.advancedClasses.classSetFound");
			notice.components.emplace_back(ComponentType::ARTIFACT, artifact);
			handler.showInfoDialog(&notice);
			return true;
		}
	}
	return false;
}

inline void classSetVictory(CGameHandler & handler, const CGHeroInstance & hero, bool hadCommander)
{
	EraGameplayChange change;
	change.system = "advancedClasses";
	change.state = advanced_classes::state(handler.gameInfo());
	auto & progress = change.state[advanced_classes::heroKey(hero)];
	bool changed = findClassPiece(handler, hero, progress["classArtifactsFound"], hadCommander);
	constexpr std::array names{"warrior", "mage", "adventurer"};
	for(std::size_t set = 0; set < names.size(); ++set)
		if(advanced_critical::classSetPieces(hero, set) == 3)
		{
			auto & wins = progress["classSetVictories"][names[set]];
			if(wins.Integer() < hero.level)
			{
				wins.Integer() += 1;
				changed = true;
			}
		}
	if(changed)
		handler.sendAndApply(change);
}
}
