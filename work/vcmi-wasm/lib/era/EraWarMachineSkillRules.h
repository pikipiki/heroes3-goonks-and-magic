#pragma once

#include <algorithm>
#include <cstdint>

namespace era_bridge::war_machine_skills
{
inline constexpr int armySlotCount = 7;

inline constexpr int64_t firstAidHealthBudget(int heroLevel, int skillRank, bool ammoCart, int roll)
{
	return (int64_t{heroLevel} + roll) * (1 + skillRank + (ammoCart ? 1 : 0));
}

inline constexpr int firstAidRestoredCount(int initialCount, int survivorCount, int hitPoints, int64_t budget)
{
	if(survivorCount <= 0 || survivorCount >= initialCount || hitPoints <= 0 || budget <= 0)
		return 0;
	return static_cast<int>(std::min<int64_t>(initialCount - survivorCount, budget / hitPoints));
}

inline constexpr int fieldCatapultCriticalChance(int heroLevel, int catapultCount, int targetCount)
{
	if(heroLevel <= 0 || catapultCount <= 0 || targetCount <= 1)
		return 0;
	return static_cast<int>(std::min<int64_t>(75, int64_t{heroLevel} * catapultCount / 2 + 1));
}
}
