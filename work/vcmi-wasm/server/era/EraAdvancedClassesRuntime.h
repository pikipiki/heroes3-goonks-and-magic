#pragma once

#include "../CGameHandler.h"
#include "../../lib/era/EraAdvancedClassesHero.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"

namespace era_compat::advanced_classes
{
inline void store(CGameHandler & handler, const CGHeroInstance & hero, int selected, SecondarySkill promoted,
	std::optional<std::pair<int, int>> announced = std::nullopt)
{
	EraGameplayChange change;
	change.system = "advancedClasses";
	change.state = state(handler.gameInfo());
	auto & progress = change.state[heroKey(hero)];
	progress["class"].Integer() = selected;
	if(promoted.hasValue())
		progress["skills"][skillKey(promoted)].Integer() = skillRank(hero, promoted) + 1;
	if(announced)
	{
		progress["announcedClass"].Integer() = announced->first;
		progress["announcedRank"].Integer() = announced->second;
	}
	handler.sendAndApply(change);
}

inline void updateClass(CGameHandler & handler, const CGHeroInstance & hero)
{
	if(!enabled(handler.gameInfo()))
		return;
	const auto points = classPoints(hero);
	const int previous = chosenClass(hero);
	const auto current = chooseClass(points, previous);
	const auto nextRank = classRank(points, current);
	const int activeClass = current & eligibleClassMask(points);
	const auto & progress = state(handler.gameInfo())[heroKey(hero)];
	const bool changed = activeClass != progress["announcedClass"].Integer() || nextRank != progress["announcedRank"].Integer();
	if(changed || current != previous)
		store(handler, hero, current, SecondarySkill::NONE, std::pair{activeClass, nextRank});
	if(!hero.getOwner().isValidPlayer() || !changed || !nextRank)
		return;

	InfoWindow notice;
	notice.player = hero.getOwner();
	notice.text.appendTextID("tum-era.advancedClasses.promotion");
	notice.text.replaceRawString(hero.getNameTranslated());
	notice.text.replaceRawString(LIBRARY->generaltexth->translate("tum-era.advancedClasses.rank." + std::to_string(nextRank)));
	notice.text.replaceRawString(LIBRARY->generaltexth->translate("tum-era.advancedClasses.class." + std::to_string(activeClass)));
	handler.showInfoDialog(&notice);
}

inline bool promoteSkill(CGameHandler & handler, const CGHeroInstance & hero, SecondarySkill skill)
{
	if(!canPromote(hero, skill))
		return false;
	const int selected = chooseClass(classPoints(hero), chosenClass(hero));
	store(handler, hero, selected, skill);
	return true;
}
}
