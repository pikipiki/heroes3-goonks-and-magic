#pragma once

#include <algorithm>
#include <array>
#include <string_view>

namespace era_compat::sorcery_remote
{
inline constexpr bool warehouseAnimation(std::string_view normalizedPath)
{
	const auto separator = normalizedPath.find_last_of("/\\");
	if(separator != std::string_view::npos)
		normalizedPath.remove_prefix(separator + 1);
	constexpr std::array<std::string_view, 8> warehouses{"AVWRHSWD", "AVWRHSMC", "AVWRHSOR", "AVWRHSSF", "AVWRHSCR", "AVWRHSGM", "AVWRHSGL", "AVWRHSMT"};
	return std::ranges::find(warehouses, normalizedPath) != warehouses.end();
}

struct Position
{
	int x;
	int y;
	int floor;
};

inline constexpr bool reachable(Position from, Position to, int level, int rank)
{
	const int range = level / 5 + 2 + 2 * rank;
	const int deltaX = from.x - to.x;
	const int deltaY = from.y - to.y;
	return from.floor == to.floor && (deltaX != 0 || deltaY != 0) && deltaX * deltaX + deltaY * deltaY < range * range;
}
}
