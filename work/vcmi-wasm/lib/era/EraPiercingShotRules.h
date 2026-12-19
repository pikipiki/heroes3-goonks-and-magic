#pragma once

#include <algorithm>
#include <cstdint>

namespace era_bridge::piercing_shot
{
inline constexpr int defense(int current, bool marksman)
{
	return std::max(0, current - (marksman ? current / 5 + 3 : current / 10));
}

inline constexpr int behind(int shooter, int target)
{
	constexpr int width = 17;
	const int sideways = target % width - shooter % width;
	const int down = target / width - shooter / width;
	const bool evenTargetRow = (target / width) % 2 == 0;
	if(down >= -1 && down <= 1)
		return target + static_cast<int>(sideways > 0) - static_cast<int>(sideways < 0);
	const int offset = static_cast<int>(sideways >= 0 && evenTargetRow) - static_cast<int>(sideways <= 0 && !evenTargetRow);
	return target + (down > 0 ? width : -width) + offset;
}

struct SpellMasteries
{
	int bless;
	int curse;
	int airShield;
};

inline constexpr std::int64_t secondaryDamage(std::int64_t count, int attack, int defense, int archery, SpellMasteries spells)
{
	const auto base = spells.curse > 0 ? count * (spells.curse == 1 ? 4 : 3) / 2 : spells.bless > 0 ? count * (spells.bless == 1 ? 10 : 11) / 2 : count * 4;
	const auto bonus = std::clamp(base / 20 + attack - defense, std::int64_t{0}, base * 3);
	const auto defenseGap = static_cast<std::int64_t>(defense) - attack;
	const auto multiplier = 100 - std::clamp<std::int64_t>(defenseGap * 5 / 2, 0, 100);
	const auto damage = (base + bonus + base * archery / 100) * multiplier / 100;
	return std::max<std::int64_t>(1, damage / (spells.airShield > 1 ? 6 : spells.airShield > 0 ? 4 : 2));
}
}
