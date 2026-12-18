#pragma once

#include <algorithm>
#include <array>
#include <cstddef>

namespace era_compat::advanced_classes
{
inline constexpr int Unassigned = 0;
inline constexpr int Warrior = 1;
inline constexpr int Mage = 2;
inline constexpr int Adventurer = 4;
inline constexpr int BattleMage = Warrior | Mage;
inline constexpr int Hunter = Warrior | Adventurer;
inline constexpr int Druid = Mage | Adventurer;

using Points = std::array<int, 3>;
using Skills = std::array<int, 28>;

struct SkillRule
{
	Points points;
	int classMask;
};

inline constexpr std::array<SkillRule, 28> rules{
	SkillRule{.points = {3, 3, 7}, .classMask = Adventurer},
    SkillRule{.points = {7, 2, 2}, .classMask = Warrior   },
	SkillRule{.points = {3, 2, 6}, .classMask = Adventurer},
    SkillRule{.points = {2, 2, 8}, .classMask = Adventurer},
	SkillRule{.points = {2, 2, 6}, .classMask = Adventurer},
    SkillRule{.points = {4, 2, 7}, .classMask = Adventurer},
	SkillRule{.points = {6, 4, 3}, .classMask = Warrior   },
    SkillRule{.points = {1, 7, 3}, .classMask = Mage      },
	SkillRule{.points = {4, 6, 3}, .classMask = Mage      },
    SkillRule{.points = {6, 3, 4}, .classMask = Warrior   },
	SkillRule{.points = {6, 4, 3}, .classMask = Warrior   },
    SkillRule{.points = {3, 4, 6}, .classMask = Adventurer},
	SkillRule{.points = {4, 4, 4}, .classMask = Unassigned},
    SkillRule{.points = {4, 2, 6}, .classMask = Adventurer},
	SkillRule{.points = {2, 6, 3}, .classMask = Mage      },
    SkillRule{.points = {2, 6, 3}, .classMask = Mage      },
	SkillRule{.points = {2, 6, 3}, .classMask = Mage      },
    SkillRule{.points = {1, 7, 2}, .classMask = Mage      },
	SkillRule{.points = {3, 7, 3}, .classMask = Mage      },
    SkillRule{.points = {7, 3, 2}, .classMask = Warrior   },
	SkillRule{.points = {6, 3, 3}, .classMask = Warrior   },
    SkillRule{.points = {2, 3, 6}, .classMask = Adventurer},
	SkillRule{.points = {8, 1, 1}, .classMask = Warrior   },
    SkillRule{.points = {7, 1, 2}, .classMask = Warrior   },
	SkillRule{.points = {4, 7, 2}, .classMask = Mage      },
    SkillRule{.points = {1, 8, 2}, .classMask = Mage      },
	SkillRule{.points = {6, 4, 3}, .classMask = Warrior   },
    SkillRule{.points = {2, 2, 6}, .classMask = Adventurer},
};

inline constexpr std::array<int, 3> classComponents{Warrior, Mage, Adventurer};
inline constexpr int masterThreshold = 35;
inline constexpr int grandmasterThreshold = 58;
inline constexpr int expert = 3;
inline constexpr int master = 4;
inline constexpr int grandmaster = 5;

inline constexpr std::array<std::array<int, 5>, 28> numericValues{
	{{25, 60, 75, 75, 75},     {10, 25, 50, 65, 75},
	 {15, 20, 25, 30, 35},     {1, 2, 3, 4, 5},
	 {20, 24, 28, 32, 35},     {0, 0, 0, 20, 25},
	 {1, 2, 3, 4, 5},          {0, 0, 0, 5, 10},
	 {6, 10, 15, 20, 30},      {1, 2, 3, 4, 5},
	 {50, 75, 100, 150, 200},  {50, 65, 75, 85, 100},
	 {5, 10, 15, 20, 25},      {250, 500, 750, 1000, 2000},
	 {0, 0, 0, 10, 25},        {0, 0, 0, 10, 25},
	 {0, 0, 0, 10, 25},        {0, 0, 0, 10, 25},
	 {2, 3, 4, 4, 5},          {1, 1, 2, 3, 4},
	 {50, 100, 150, 250, 500}, {20, 30, 40, 60, 75},
	 {10, 20, 30, 35, 40},     {5, 10, 15, 20, 25},
	 {25, 50, 75, 100, 125},   {10, 20, 30, 40, 50},
	 {10, 15, 20, 25, 30},     {2, 4, 6, 8, 10}}
};

inline constexpr std::array<std::array<int, 7>, 2> nobilityRecruits{
	{{20, 10, 6, 5, 4, 3, 1}, {25, 15, 10, 8, 6, 4, 2}}
};

inline constexpr int wisdomPower(int rank)
{
	return rank == grandmaster ? 7 : rank == master ? 5 : 0;
}

inline constexpr int wisdomCriticalDamage(int rank)
{
	return rank == grandmaster ? 145 : rank == master ? 135 : 100;
}

inline constexpr int nobilityChestBonus(int rank)
{
	return rank == grandmaster ? 1500 : rank == master ? 1000 : 0;
}

inline constexpr int numericValue(std::size_t skillIndex, int rank)
{
	return skillIndex < numericValues.size() && rank >= 1 && rank <= grandmaster ? numericValues[skillIndex][rank - 1] : 0;
}

inline constexpr Points skillPoints(const Skills & skills)
{
	Points result{};
	for(std::size_t index = 0; index < rules.size(); ++index)
	{
		const auto & rule = rules[index];
		if(skills[index] == 0)
			continue;
		for(std::size_t group = 0; group < result.size(); ++group)
			result[group] += rule.points[group] + (rule.classMask == classComponents[group] && skills[index] >= master ? 2 : 0);
	}
	return result;
}

inline constexpr Points heroOffset(int heroType)
{
	switch(heroType)
	{
		case 4:
			return {-7, 0, 7};
		case 9:
			return {5, 0, -5};
		case 35:
		case 59:
		case 61:
		case 77:
		case 95:
		case 120:
		case 137:
		case 139:
			return {6, -4, 0};
		case 69:
		case 70:
		case 78:
		case 79:
			return {2, -4, 2};
		case 107:
		case 108:
			return {1, 1, 0};
		default:
			return {};
	}
}

inline constexpr int eligibleClassMask(const Points & points)
{
	int result = Unassigned;
	for(std::size_t group = 0; group < points.size(); ++group)
		if(points[group] >= masterThreshold)
			result |= classComponents[group];
	return result;
}

inline constexpr int chooseClass(const Points & points, int current)
{
	const int eligible = eligibleClassMask(points);
	for(const int candidate : {Druid, Hunter, BattleMage, Adventurer, Mage, Warrior})
		if((eligible & candidate) == candidate && (current & candidate) == current)
			return candidate;
	return current;
}

inline constexpr int classRank(const Points & points, int chosen)
{
	chosen &= eligibleClassMask(points);
	if(chosen == Unassigned)
		return 0;
	if(chosen == BattleMage || chosen == Hunter || chosen == Druid)
		return master;
	for(std::size_t group = 0; group < points.size(); ++group)
		if(chosen == classComponents[group] && points[group] >= grandmasterThreshold)
			return grandmaster;
	return master;
}

inline constexpr bool canPromote(const Points & points, int chosen, std::size_t skillIndex, int skillRank)
{
	if(skillIndex >= rules.size() || skillRank < expert)
		return false;
	const int required = rules[skillIndex].classMask;
	return (required == Unassigned || (required & chosen & eligibleClassMask(points)) != 0) && skillRank < classRank(points, chosen);
}
}
