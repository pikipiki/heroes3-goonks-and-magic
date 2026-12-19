#pragma once

#include <algorithm>
#include <array>
#include <cstdint>

namespace era_bridge::karmic_battles
{
struct Reinforcements
{
	int stacks;
	int multiplier;
	int center;
	int stride;
};

inline constexpr Reinforcements formation(int roll)
{
	if(roll < 1)
		return {.stacks = 0, .multiplier = 0, .center = 0, .stride = 0};
	if(roll <= 3)
		return {.stacks = 6, .multiplier = 1, .center = 5, .stride = 34};
	if(roll <= 5)
		return {.stacks = 3, .multiplier = 2, .center = 39, .stride = 34};
	if(roll <= 7)
		return {.stacks = 1, .multiplier = 4, .center = 91, .stride = 0};
	return {.stacks = 2, .multiplier = 1, .center = 73, .stride = 34};
}

inline constexpr std::array<std::array<int, 4>, 14> calculatedTypes{
	{
     {139, 118, -1, -1},
     {119, 138, -1, -1},
     {112, 140, 143, -1},
     {127, 159, 159, -1},
     {115, 141, 142, -1},
     {123, 166, 192, -1},
     {114, 164, 137, -1},
     {129, 165, 167, -1},
     {113, 170, 194, -1},
     {125, 171, 144, -1},
     {120, 169, 193, -1},
     {121, 172, 136, 195},
     {130, 168, -1, -1},
     {131, 168, -1, -1},
	 }
};

inline constexpr int randomTier(int counter)
{
	return std::clamp(counter / 10, 0, 13);
}

inline constexpr bool randomUpgrade(int counter)
{
	return randomTier(counter) != 6;
}

inline constexpr std::uint32_t randomStackSeed(std::uint32_t seed, int center, int stride, int index)
{
	return seed + static_cast<std::uint32_t>((2 * center - stride) * (index + 1) - 10'000'000);
}

inline constexpr std::int64_t aiExperience(int counter)
{
	const std::int64_t rank = counter / 10 + 1;
	return rank * rank * 100;
}

struct Plan
{
	int roll = -1;
	int counter = 1;
	unsigned seed = 0;
	bool spawned = false;
};
}
