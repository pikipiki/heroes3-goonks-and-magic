#pragma once

#include <algorithm>
#include <array>
#include <cstdint>

namespace era_bridge::espionage
{
enum class Assignment : std::uint8_t
{
	None,
	Ready,
	Infiltrating,
	Protecting
};
enum class Mission : std::uint8_t
{
	Report,
	Resource,
	Spell,
	Sabotage,
	Garrison,
	Dwelling
};

inline constexpr int travelDays(Assignment assignment)
{
	return assignment == Assignment::Protecting ? 1 : 3;
}

struct TownSecurity
{
	int fort;
	bool sameFaction;
	bool counterspy;
};

inline constexpr int risk(int dice, int rank, TownSecurity security, int previous)
{
	const auto score = static_cast<std::int64_t>(dice) - 2 * static_cast<std::int64_t>(rank) + 5 * static_cast<std::int64_t>(security.fort)
					 - (security.sameFaction ? 10 : 0) + (security.counterspy ? 30 : 0) + 16 * static_cast<std::int64_t>(previous);
	return static_cast<int>(std::clamp<std::int64_t>(score, 1, 100));
}

inline constexpr int succeedsThrough(Mission mission, int spellLevel)
{
	switch(mission)
	{
		case Mission::Report:
			return 95;
		case Mission::Sabotage:
			return 60;
		case Mission::Spell:
			return 90 - 10 * spellLevel;
		default:
			return 90;
	}
}

inline constexpr bool exposed(Mission mission, int score, int spellLevel)
{
	return score > (mission == Mission::Sabotage ? 90 : succeedsThrough(mission, spellLevel));
}

struct SabotageAttempt
{
	int building;
	int score;
};

template<typename Draw, typename Roll, typename IsBuilt>
constexpr SabotageAttempt attemptSabotage(Draw draw, Roll roll, IsBuilt isBuilt)
{
	constexpr std::array sourceBuildings{0,  1,  2,  3,  4,  6,  6,  11, 12, 13, 11, 11, 12, 13, 14, 15, 16,
										 17, 18, 19, 21, 21, 22, 23, 24, 25, 30, 31, 32, 33, 30, 31, 32};
	for(int attempt = 0; attempt < 21; ++attempt)
	{
		const auto building = sourceBuildings.at(draw(0, static_cast<int>(sourceBuildings.size()) - 1));
		const auto score = roll();
		if(score > succeedsThrough(Mission::Sabotage, 0) || isBuilt(building))
			return {.building = building, .score = score};
	}
	return {.building = -1, .score = 0};
}

inline constexpr std::int64_t stolen(std::int64_t quantity, int rank, bool gold)
{
	return std::min(quantity, (quantity / 10 + static_cast<std::int64_t>(rank) * (gold ? 100 : 1)) / 2);
}

inline constexpr int casualtyCount(int rank, int tier, bool dwelling)
{
	return std::max(0, rank - (dwelling ? 3 : 4)) / std::max(tier, 1);
}
}
