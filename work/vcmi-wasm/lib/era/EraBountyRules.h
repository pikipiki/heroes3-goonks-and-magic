#pragma once

#include <algorithm>
#include <cstdint>

namespace era_bridge::bounty
{
inline constexpr int maxBands(int width, int height, int floors)
{
	return std::clamp(width * height * floors / 5000 + 1, 1, 8);
}

inline constexpr int reward(int day)
{
	return ((day - 1) / 7 + 1) * 750;
}

inline constexpr int sourceCreature(int faction, int grade)
{
	const int id = faction * 14 + grade;
	if(id == 120)
		return 123;
	if(id == 121)
		return 127;
	if(id >= 126)
		return id + 11 == 145 ? 125 : id + 11 == 146 ? 129 : id + 11;
	return id;
}

inline constexpr int growthLimit(int nativeTier)
{
	return std::max(0, 5 - nativeTier);
}

inline constexpr int spellDraws(int knowledge)
{
	return 1 + std::max(0, knowledge) / 3;
}

inline constexpr int spellLevelLimit(int knowledge, int wisdom)
{
	return std::clamp(std::min(knowledge, 2 + wisdom), 2, 5);
}
}
