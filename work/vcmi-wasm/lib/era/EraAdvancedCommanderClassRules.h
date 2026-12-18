#pragma once

#include "EraAdvancedCommanderProfiles.h"

namespace era_compat::advanced_commander
{
inline constexpr const Profile * profile(Role role)
{
	const auto found = std::ranges::find(profiles, role, &Profile::role);
	return found == profiles.end() ? nullptr : &*found;
}

inline constexpr int killLimit(Role role, int level)
{
	return role == Role::Ancient ? 9999 : 3 * std::clamp(level, 1, 2000) + 17;
}

inline constexpr bool mastered(Role role, int level, int kills)
{
	return kills > (role == Role::Ancient ? 100 : killLimit(role, level) / 2);
}

inline constexpr int value(Factor factor, int level, int kills, int ancient)
{
	const int base = factor.base;
	switch(factor.scale)
	{
		case Scale::Fixed:
			return base;
		case Scale::Kills:
			return base + kills;
		case Scale::HalfKills:
			return base + kills / 2;
		case Scale::DoubleKills:
			return base + 2 * kills;
		case Scale::QuarterKills:
			return base + kills / 4;
		case Scale::FifthKills:
			return base + kills / 5;
		case Scale::ThreeQuarterKills:
			return base + kills / 4 * 3;
		case Scale::KillsAndLevel:
			return base + kills + level;
		case Scale::DoubleKillsAndLevel:
			return base + 2 * kills + level;
		case Scale::Ancient:
			return base + ancient;
	}
	return base;
}

inline constexpr int promotionKills = 30;
inline constexpr int battleKillLimit = 4;
inline constexpr std::array
	baseRoles{Role::Fighter, Role::Ranger, Role::Defender, Role::Caster, Role::Supporter, Role::Leader, Role::Scout, Role::Undead, Role::FireMage};
inline constexpr std::array upgrades{
	std::array{Role::Dragonslayer, Role::Paladin,     Role::None   },
	std::array{Role::Sniper,       Role::Marksman,    Role::None   },
	std::array{Role::Retaliator,   Role::Avenger,     Role::None   },
	std::array{Role::Archmage,     Role::Warden,      Role::None   },
	std::array{Role::Constructor,  Role::Arcanist,    Role::None   },
	std::array{Role::King,         Role::General,     Role::None   },
	std::array{Role::Prospector,   Role::Lancer,      Role::None   },
	std::array{Role::Lich,         Role::Necromancer, Role::Vampire},
	std::array{Role::Ancient,      Role::None,        Role::None   },
};
}
