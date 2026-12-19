#pragma once

#include <algorithm>
#include <array>
#include <cstdint>
#include <limits>

namespace era_bridge::training_sites
{
inline constexpr std::array battleSkills{1, 6, 9, 10, 19, 20, 22, 23};
inline constexpr std::array magicSkills{7, 8, 11, 14, 15, 16, 17, 18, 24, 25, 7, 14, 15, 16, 17};
inline constexpr std::array battleArtifacts{7, 8, 9, 10, 11, 18, 19, 20, 21, 22, 31, 38, 39, 40, 60, 91, 146, 147, 148, 152, 154};
inline constexpr std::array spellPrices{700,  300,  500,  400,  100,  400,  2000, 1000, 2000, 2000, 300, 300,  300,  200,  600,  600, 800,  1000,
										2000, 1700, 700,  600,  1000, 1500, 500,  400,  1700, 500,  300, 800,  100,  100,  100,  100, 1000, 600,
										500,  600,  2000, 1200, 1500, 600,  500,  500,  700,  600,  400, 600,  1700, 200,  500,  200, 200,  800,
										800,  800,  500,  1800, 1300, 1700, 300,  800,  1000, 800,  100, 1500, 1200, 1200, 1200, 1200};
inline constexpr int bookPrice = 250;

inline constexpr int primaryPrice(int baseValue, bool wizardry, bool human)
{
	if(!human)
		return 0;
	const auto levels = std::max<std::int64_t>(0, static_cast<std::int64_t>(baseValue) - static_cast<int>(wizardry));
	return static_cast<int>(std::min<std::int64_t>(levels * 500, std::numeric_limits<int>::max()));
}

inline constexpr int secondaryPrice(int rank, int known, int capacity)
{
	const auto additionalSlots = rank == 0 ? std::max<std::int64_t>(0, static_cast<std::int64_t>(known) - capacity + 1) : 0;
	return static_cast<int>(std::min<std::int64_t>(3000 + additionalSlots * 50000, std::numeric_limits<int>::max()));
}

inline constexpr int selectedSpellLevel(int day)
{
	return (day * 11 / 7) % 4 + 1;
}
}
