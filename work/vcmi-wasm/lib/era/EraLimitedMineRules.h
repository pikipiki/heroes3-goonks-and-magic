#pragma once

#include <algorithm>

namespace era_bridge::limited_mines
{
constexpr int minimumDays(int mapWidth, int levels)
{
	return 10 * std::max(1, mapWidth / 36 + static_cast<int>(levels > 1));
}

constexpr int afterDayOfProduction(int days)
{
	return std::max(0, days - 1);
}
}
