#pragma once

#include <algorithm>
#include <array>

namespace era_bridge::transformation_altar
{
inline constexpr int neutral = -1;

constexpr bool canTransform(int creature, int fightValue, int darknessDragonValue)
{
	return creature >= 0 && (creature < 159 || creature > 163) && fightValue <= darknessDragonValue;
}

constexpr int convertedTier(int tier, int fightValue, int bloodDragonValue)
{
	return tier >= 6 && fightValue >= bloodDragonValue ? 7 : tier;
}

constexpr std::array<int, 8> manaChoices(int mana)
{
	const auto available = std::clamp(mana, 0, 100);
	return {available, available * 3 / 4, available * 2 / 3, available / 2,
		available / 3, available * 3 / 4, available / 10, 0};
}

constexpr int destination(int requested, int mana, int roll, int randomFaction)
{
	return roll <= mana ? requested : randomFaction;
}

constexpr int week(int day)
{
	return (std::max(1, day) - 1) / 7;
}
}
