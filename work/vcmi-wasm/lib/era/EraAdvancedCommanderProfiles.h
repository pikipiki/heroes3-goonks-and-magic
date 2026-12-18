#pragma once

#include <algorithm>
#include <array>
#include <cstdint>

namespace era_compat::advanced_commander
{
enum class Role : std::uint8_t
{
	None = 0,
	Fighter = 1,
	Ranger,
	Defender,
	Caster,
	Supporter,
	Leader,
	Scout,
	Undead,
	FireMage,
	Dragonslayer = 11,
	Sniper,
	Retaliator,
	Archmage,
	Constructor,
	King,
	Prospector,
	Lich,
	Vampire,
	Paladin = 21,
	Marksman,
	Avenger,
	Warden,
	Arcanist,
	General,
	Lancer,
	Necromancer,
	Ancient,
};

enum class Scale : std::uint8_t
{
	Fixed,
	Kills,
	HalfKills,
	DoubleKills,
	QuarterKills,
	FifthKills,
	ThreeQuarterKills,
	KillsAndLevel,
	DoubleKillsAndLevel,
	Ancient,
};

struct Factor
{
	int base = 100;
	Scale scale = Scale::Fixed;
};

struct Profile
{
	Role role = Role::None;
	std::array<Factor, 8> percent{};
	int speedOffset = 0;
	int avoidMagic = 0;
	int reduceMagic = 0;
};

inline constexpr Factor factor(int base, Scale scale = Scale::Fixed)
{
	return {.base = base, .scale = scale};
}

inline constexpr std::array profiles{
	Profile{
			.role = Role::Fighter,
			.percent = {{factor(100), factor(70), factor(120, Scale::ThreeQuarterKills), factor(90), factor(100), factor(60), factor(60), factor(50)}},
			.speedOffset = -1,
			.avoidMagic = 0,
			.reduceMagic = 5
	},
	Profile{
			.role = Role::Ranger,
			.percent = {{factor(120, Scale::HalfKills), factor(75), factor(100), factor(90), factor(100), factor(75), factor(75), factor(50)}},
			.speedOffset = -1,
			.avoidMagic = 0,
			.reduceMagic = 5
	},
	Profile{
			.role = Role::Defender,
			.percent = {{factor(85), factor(120, Scale::HalfKills), factor(80), factor(110, Scale::QuarterKills), factor(90), factor(75), factor(90), factor(50)}},
			.speedOffset = 1,
			.avoidMagic = 10,
			.reduceMagic = 20
	},
	Profile{
			.role = Role::Caster,
			.percent = {{factor(75), factor(85), factor(75), factor(90), factor(80), factor(119, Scale::DoubleKillsAndLevel), factor(110), factor(50)}},
			.speedOffset = 0,
			.avoidMagic = 20,
			.reduceMagic = 20
	},
	Profile{
			.role = Role::Supporter,
			.percent = {{factor(75), factor(110), factor(75), factor(100), factor(110), factor(100, Scale::HalfKills), factor(120, Scale::Kills), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 10,
			.reduceMagic = 10
	},
	Profile{
			.role = Role::Leader,
			.percent = {{factor(90), factor(90), factor(90), factor(110), factor(90), factor(100), factor(110), factor(120, Scale::Kills)}},
			.speedOffset = 1,
			.avoidMagic = 10,
			.reduceMagic = 10
	},
	Profile{
			.role = Role::Scout,
			.percent = {{factor(75), factor(80), factor(75), factor(90), factor(110, Scale::HalfKills), factor(85), factor(100), factor(50)}},
			.speedOffset = 2,
			.avoidMagic = 10,
			.reduceMagic = 10
	},
	Profile{
			.role = Role::Undead,
			.percent = {{factor(90), factor(85), factor(100), factor(66, Scale::Kills), factor(90), factor(90), factor(80), factor(50)}},
			.speedOffset = 1,
			.avoidMagic = 5,
			.reduceMagic = 0
	},
	Profile{
			.role = Role::FireMage,
			.percent = {{factor(1), factor(80), factor(1), factor(90, Scale::HalfKills), factor(100), factor(110, Scale::DoubleKills), factor(120), factor(100)}},
			.speedOffset = 1,
			.avoidMagic = 10,
			.reduceMagic = 25
	},
	Profile{
			.role = Role::Dragonslayer,
			.percent = {{factor(100), factor(70), factor(150), factor(90), factor(90), factor(70), factor(70), factor(60)}},
			.speedOffset = -1,
			.avoidMagic = 10,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::Sniper,
			.percent = {{factor(145), factor(70), factor(110), factor(80), factor(90), factor(60), factor(75), factor(50)}},
			.speedOffset = 1,
			.avoidMagic = 5,
			.reduceMagic = 10
	},
	Profile{
			.role = Role::Retaliator,
			.percent = {{factor(90), factor(130, Scale::QuarterKills), factor(80), factor(110, Scale::FifthKills), factor(90), factor(90), factor(90), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 10,
			.reduceMagic = 20
	},
	Profile{
			.role = Role::Archmage,
			.percent = {{factor(80), factor(90), factor(80), factor(90), factor(80), factor(139, Scale::KillsAndLevel), factor(110), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 20,
			.reduceMagic = 20
	},
	Profile{
			.role = Role::Constructor,
			.percent = {{factor(80), factor(115), factor(80), factor(100), factor(100), factor(100, Scale::HalfKills), factor(140, Scale::HalfKills), factor(70)}},
			.speedOffset = 1,
			.avoidMagic = 15,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::King,
			.percent = {{factor(80), factor(90), factor(80), factor(110), factor(90), factor(80), factor(80), factor(140)}},
			.speedOffset = 0,
			.avoidMagic = 15,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::Prospector,
			.percent = {{factor(60), factor(100), factor(60), factor(100), factor(130), factor(90), factor(85), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 15,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::Lich,
			.percent = {{factor(90), factor(90), factor(100), factor(80, Scale::QuarterKills), factor(100), factor(90), factor(100), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 20,
			.reduceMagic = 5
	},
	Profile{
			.role = Role::Vampire,
			.percent = {{factor(90, Scale::HalfKills), factor(90), factor(90), factor(75, Scale::QuarterKills), factor(90), factor(90), factor(80), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 20,
			.reduceMagic = 5
	},
	Profile{
			.role = Role::Paladin,
			.percent = {{factor(100), factor(80), factor(140), factor(100), factor(85), factor(80), factor(50), factor(70)}},
			.speedOffset = -1,
			.avoidMagic = 15,
			.reduceMagic = 10
	},
	Profile{
			.role = Role::Marksman,
			.percent = {{factor(135), factor(80), factor(65), factor(80), factor(90), factor(60), factor(75), factor(50)}},
			.speedOffset = 0,
			.avoidMagic = 5,
			.reduceMagic = 10
	},
	Profile{
			.role = Role::Avenger,
			.percent = {{factor(80), factor(140, Scale::QuarterKills), factor(80), factor(120, Scale::FifthKills), factor(90), factor(90), factor(90), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 10,
			.reduceMagic = 20
	},
	Profile{
			.role = Role::Warden,
			.percent = {{factor(80), factor(90), factor(80), factor(100), factor(100), factor(139, Scale::KillsAndLevel), factor(110), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 20,
			.reduceMagic = 20
	},
	Profile{
			.role = Role::Arcanist,
			.percent = {{factor(80), factor(100), factor(80), factor(110), factor(100), factor(100, Scale::HalfKills), factor(120, Scale::Kills), factor(70)}},
			.speedOffset = 0,
			.avoidMagic = 15,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::General,
			.percent = {{factor(90), factor(100), factor(80), factor(110), factor(90), factor(100), factor(100), factor(140)}},
			.speedOffset = 1,
			.avoidMagic = 15,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::Lancer,
			.percent = {{factor(80), factor(90), factor(80), factor(90), factor(130), factor(80), factor(85), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 15,
			.reduceMagic = 15
	},
	Profile{
			.role = Role::Necromancer,
			.percent = {{factor(90), factor(90), factor(90), factor(85, Scale::QuarterKills), factor(90), factor(90), factor(100), factor(60)}},
			.speedOffset = 1,
			.avoidMagic = 20,
			.reduceMagic = 5
	},
	Profile{
			.role = Role::Ancient,
			.percent =
			{{factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient),
			  factor(100, Scale::Ancient)}},
			.speedOffset = 0,
			.avoidMagic = 10,
			.reduceMagic = 10
	},
};

}
