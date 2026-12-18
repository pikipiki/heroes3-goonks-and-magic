#pragma once

#include <array>
#include <string_view>

namespace era_bridge::commander_artifacts
{
enum class WearSlot
{
	Weapon,
	Torso,
	Head,
	Neck,
	Feet,
	Shield,
	Ring
};

struct Definition
{
	std::string_view key;
	WearSlot slot;
	unsigned primarySkills;
};

inline constexpr std::array<Definition, 10> definitions{{
	{"wake-of-gods.commanders:axeOfSmashing", WearSlot::Weapon, 1},
	{"wake-of-gods.commanders:mithrilMail", WearSlot::Torso, 2},
	{"wake-of-gods.commanders:swordOfSharpness", WearSlot::Weapon, 1},
	{"wake-of-gods.commanders:helmOfImmortality", WearSlot::Head, 2},
	{"wake-of-gods.commanders:pendantOfSorcery", WearSlot::Neck, 4},
	{"wake-of-gods.commanders:bootsOfHaste", WearSlot::Feet, 8},
	{"wake-of-gods.commanders:bowOfSeeking", WearSlot::Shield, 1},
	{"wake-of-gods.commanders:dragonEyeRing", WearSlot::Ring, 12},
	{"wake-of-gods.commanders:hardenedShield", WearSlot::Shield, 2},
	{"wake-of-gods.commanders:slavasRingOfPower", WearSlot::Ring, 15}
}};

constexpr const Definition * definition(std::string_view key)
{
	for(const auto & entry : definitions)
		if(entry.key == key)
			return &entry;
	return nullptr;
}
}
