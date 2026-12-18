#pragma once

#include "EraAdvancedArtifactSetRules.h"
#include <array>

namespace era_compat::advanced_critical
{
struct Critical
{
	int chance = 0;
	int damage = 125;

	constexpr void add(Critical extra)
	{
		chance += extra.chance;
		damage += extra.damage;
	}
};

inline constexpr std::array<Critical, 6> wisdom{
	{{.chance = 0, .damage = 0},
	 {.chance = 0, .damage = 0},
	 {.chance = 0, .damage = 0},
	 {.chance = 0, .damage = 0},
	 {.chance = 5, .damage = 10},
	 {.chance = 10, .damage = 20}}
};
inline constexpr std::array<Critical, 6> mysticism{
	{{.chance = 0, .damage = 0},
	 {.chance = 3, .damage = 6},
	 {.chance = 4, .damage = 8},
	 {.chance = 5, .damage = 10},
	 {.chance = 7, .damage = 15},
	 {.chance = 10, .damage = 20}}
};
inline constexpr std::array<Critical, 6> scholar{
	{{.chance = 0, .damage = 0},
	 {.chance = 6, .damage = 5},
	 {.chance = 8, .damage = 10},
	 {.chance = 10, .damage = 15},
	 {.chance = 15, .damage = 20},
	 {.chance = 20, .damage = 25}}
};
inline constexpr std::array<Critical, 6> intelligence{
	{{.chance = 0, .damage = 0},
	 {.chance = 1, .damage = 6},
	 {.chance = 2, .damage = 8},
	 {.chance = 3, .damage = 10},
	 {.chance = 4, .damage = 15},
	 {.chance = 5, .damage = 20}}
};
inline constexpr std::array<Critical, 6> sorcery{
	{{.chance = 0, .damage = 0},
	 {.chance = 2, .damage = 5},
	 {.chance = 4, .damage = 10},
	 {.chance = 6, .damage = 15},
	 {.chance = 8, .damage = 20},
	 {.chance = 10, .damage = 25}}
};
inline constexpr std::array resistancePenalty{0, 10, 15, 20, 25, 30};

template<typename Equipped>
constexpr Critical spellArtifacts(const Equipped & equipped)
{
	using namespace advanced_artifacts;
	const auto dragonCount = equippedPieces(dragon, equipped);
	const auto light = equippedPieces(priestOfLight, equipped) >= 4;
	const auto dark = equippedPieces(priestOfDarkness, equipped) >= 4;
	const auto alliance = equippedPieces(angelicAlliance, equipped) >= 4;
	return Critical{
		.chance = 5 * equippedPieces(wizardsKnowledge, equipped) + 4 * equipped(21) + 6 * equipped(22) + 8 * equipped(23) + 15 * equipped(24) + 3 * equipped(48)
				+ 3 * equipped(46) + 15 * equipped(135) + (equippedPieces(adventurersFidelity, equipped) >= 3 ? 10 : 0) + (dragonCount >= 4 ? 5 : 0) + 5 * light
				+ 5 * alliance,
		.damage = 20 * equipped(30) + 20 * equipped(135) + 5 * equipped(27) + 10 * equipped(28) + 15 * equipped(29) + 5 * alliance + 10 * light + 10 * dark
				+ (dragonCount >= 5 ? 20 : 0) + (equippedPieces(elementalUnity, equipped) >= 2 ? 10 : 0),
	};
}

template<typename Equipped>
constexpr Critical physicalArtifacts(const Equipped & equipped)
{
	using namespace advanced_artifacts;
	const auto dragonCount = equippedPieces(dragon, equipped);
	const auto light = equippedPieces(priestOfLight, equipped) >= 4;
	const auto dark = equippedPieces(priestOfDarkness, equipped) >= 4;
	return Critical{
		.chance = 5 * equipped(7) + 3 * equipped(48) + 3 * equipped(46) + (equippedPieces(adventurersFidelity, equipped) >= 3 ? 5 : 0) + 5 * light
				+ (dragonCount >= 4 ? 5 : 0),
		.damage = 10 * light + 10 * dark + (dragonCount >= 5 ? 20 : 0),
	};
}
}
