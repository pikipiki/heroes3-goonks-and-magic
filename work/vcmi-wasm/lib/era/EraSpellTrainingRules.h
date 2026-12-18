#pragma once

#include <algorithm>
#include <array>
#include <span>

namespace era_compat::spell_training
{
inline constexpr int maxProgress = 100000;
inline constexpr std::array shield{2, 6, 11, 17, 24, 32, 41, 50, 61, 73, 86, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300};
inline constexpr std::array stats{3, 7, 12, 17, 24, 32, 41, 50, 61, 73, 86, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300};
inline constexpr std::array bless{20, 40, 90, 130, 170, 220, 300, 400, 500, 600, 700, 800, 1000};
inline constexpr std::array curse{20, 35, 60, 90, 120, 150, 200, 250, 300, 350, 400, 450, 500, 550};
inline constexpr std::array shieldFire{2, 7, 12, 17, 24, 32, 41, 50, 60, 70, 80, 90, 100};
inline constexpr std::array haste{4, 13, 28, 40, 65, 85, 110, 150, 200, 250, 300, 350};
inline constexpr std::array slow{3, 8, 17, 26, 35, 45, 50, 60, 70, 80, 100, 120, 150, 160, 180, 200, 240, 260, 280, 300};
inline constexpr std::array summoning{2, 6, 10, 15, 20, 26, 32, 38, 45, 52, 60, 70, 80, 90, 100, 110, 120, 130, 140, 160, 180, 200, 250};
inline constexpr std::array protection{2, 5, 9, 13, 17, 21, 25, 29, 34, 40, 50, 65, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300};
inline constexpr std::array healing{2, 6, 11, 17, 23, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80, 85, 90, 95, 100, 120, 140, 160, 180, 200};
inline constexpr std::array prayer{10, 35, 50, 70, 130, 180, 220, 290, 350, 450, 550, 650, 800, 1000};
inline constexpr std::array moraleLuck{10, 30, 60, 100};

inline constexpr std::span<const int> milestones(int spell)
{
	switch(spell)
	{
		case 11:
		case 13:
		case 27:
		case 28:
		case 47:
			return shield;
		case 29:
		case 55:
		case 56:
			return shieldFire;
		case 30:
		case 31:
		case 32:
		case 33:
			return protection;
		case 37:
		case 38:
		case 39:
			return healing;
		case 41:
			return bless;
		case 42:
			return curse;
		case 43:
		case 44:
		case 45:
		case 46:
			return stats;
		case 48:
			return prayer;
		case 49:
		case 50:
		case 51:
		case 52:
			return moraleLuck;
		case 53:
			return haste;
		case 54:
			return slow;
		case 66:
		case 67:
		case 68:
		case 69:
			return summoning;
		default:
			return {};
	}
}

inline constexpr bool damageSpell(int spell)
{
	return spell >= 15 && spell <= 26;
}

inline constexpr int sharedSpell(int spell)
{
	if(spell >= 30 && spell <= 33)
		return 30;
	if(spell >= 66 && spell <= 69)
		return 66;
	return spell;
}

inline constexpr int castLevel(int spell, int trainingCasts)
{
	const auto thresholds = milestones(spell);
	return static_cast<int>(std::upper_bound(thresholds.begin(), thresholds.end(), trainingCasts) - thresholds.begin());
}

inline constexpr int damageLevelChance(int heroLevel, int spellLevel)
{
	return std::clamp(100 - std::max(0, spellLevel - heroLevel + 1) * 10, 0, 100);
}

inline constexpr int rawBonus(int spell, int level)
{
	switch(spell)
	{
		case 11:
			return level * 50;
		case 13:
			return level * 35;
		case 37:
			return level * 5;
		case 38:
			return level * 80;
		case 39:
		case 66:
		case 67:
		case 68:
		case 69:
			return level * 100;
		default:
			return 0;
	}
}
}
