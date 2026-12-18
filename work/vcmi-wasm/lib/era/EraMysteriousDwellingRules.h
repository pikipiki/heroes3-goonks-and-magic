#pragma once

#include <algorithm>

namespace era_bridge::mysterious_dwelling
{
struct Limits
{
	int tier;
	bool upgradeAtTop;
};

constexpr Limits limits(int heroLevel, int day)
{
	const int heroTier = heroLevel / 3;
	const int currentWeek = day / 7;
	const int weeklyTier = currentWeek / 2;
	const int maximum = std::clamp(std::max(heroTier, weeklyTier), 0, 6);
	const int remainder = heroTier < weeklyTier ? currentWeek % 2 : heroTier % 3;
	return {maximum, remainder != 0};
}

constexpr bool upgraded(Limits limit, int tier, bool roll)
{
	return roll && (tier < limit.tier || limit.upgradeAtTop);
}

constexpr int recruitCount(int tier, bool upgrade)
{
	return 17 - 2 * tier - static_cast<int>(upgrade);
}

constexpr int computerRecruitCount(int hitPoints, bool emissary, int reserve)
{
	return emissary ? 1 : std::max(1, reserve * 150 / std::max(1, hitPoints));
}
}
