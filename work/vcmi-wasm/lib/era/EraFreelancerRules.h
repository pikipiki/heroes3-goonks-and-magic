#pragma once

#include <algorithm>
#include <cstdint>
#include <limits>

namespace era_bridge::freelancers
{
constexpr int count(int level, int day)
{
	const int64_t strength = 7 - std::clamp(level, 0, 7);
	return static_cast<int>(std::clamp<int64_t>(strength * strength * day / 2, 1, std::numeric_limits<int>::max()));
}

constexpr int price(int recruitGold, int amount)
{
	return static_cast<int>(std::min<int64_t>(static_cast<int64_t>(recruitGold) * amount / 25, std::numeric_limits<int>::max()));
}

constexpr int readyOn(int hired)
{
	return hired + 2;
}

constexpr bool validSource(int source)
{
	return source >= 0 && (source < 145 || source > 149) && (source < 160 || source > 163);
}
}
