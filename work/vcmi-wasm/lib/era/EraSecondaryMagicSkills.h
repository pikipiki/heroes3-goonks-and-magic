#pragma once

#include "EraEnhancedSecondarySkills.h"
#include "../battle/CBattleInfoCallback.h"
#include "../mapObjects/CGHeroInstance.h"

namespace era_bridge::enhanced_skills
{
inline bool equipped(const CGHeroInstance * hero, int artifact)
{
	return hero && hero->hasArt(ArtifactID(artifact), true, false);
}

inline int artifactResistance(const CBattleInfoCallback & battle, BattleSide side)
{
	const auto * hero = battle.battleGetFightingHero(side);
	if(!hero || !enabled(*hero->cb, WogOption::EnhancedResistance))
		return 0;

	const auto * opponent = battle.battleGetFightingHero(battle.otherSide(side));
	if(equipped(hero, 93) || equipped(opponent, 93))
		return 0;

	return equipped(hero, 57) && equipped(hero, 58) && equipped(hero, 59) ? 20 : 0;
}

inline int counterSpellChance(const CGHeroInstance * hero)
{
	if(!hero || !enabled(*hero->cb, WogOption::EnhancedEagleEye))
		return 0;
	const int rank = hero->getSecSkillLevel(SecondarySkill::EAGLE_EYE);
	if(!rank)
		return 0;
	const bool bird = equipped(hero, 63);
	const bool watcher = equipped(hero, 64);
	const bool emblem = equipped(hero, 65);
	return 10 * rank + (bird ? 5 : 0) + (watcher ? 10 : 0) + (emblem ? 15 : 0)
		+ (bird && watcher && emblem ? 20 : 0);
}
}
