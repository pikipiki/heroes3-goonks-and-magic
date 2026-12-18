#pragma once

#include <algorithm>
#include <array>

namespace era_compat::advanced_artifacts
{
inline constexpr std::array dragon{41, 42, 43, 44, 39, 40};
inline constexpr std::array elementalUnity{79, 80, 81, 82};
inline constexpr std::array wizardsKnowledge{86, 87, 88, 89};
inline constexpr std::array championsHonor{49, 50, 51, 108};
inline constexpr std::array adventurersFidelity{45, 46, 47, 48};
inline constexpr std::array priestOfLight{103, 13, 22, 25, 9, 98};
inline constexpr std::array priestOfDarkness{104, 14, 20, 26, 8, 56};
inline constexpr std::array venom{10, 15, 19, 27};
inline constexpr std::array resistance{57, 58, 59};
inline constexpr std::array pegasusHarness{97, 69, 99};
inline constexpr std::array titansThunder{12, 18, 24, 30};
inline constexpr std::array archdevilsSuite{11, 17, 23, 29, 101};
inline constexpr std::array angelicAlliance{31, 32, 33, 34, 35, 36};
inline constexpr std::array visionOfTheEagle{63, 64, 65};
inline constexpr std::array battleMageWarDress{7, 16, 100, 28, 21};
inline constexpr std::array scouting{52, 53};

struct SpellDamageItem
{
	int artifact;
	int spell;
	int percent;
};

inline constexpr std::array spellDamageItems{
	SpellDamageItem{.artifact = 124, .spell = -1, .percent = 15},
	SpellDamageItem{.artifact = 128, .spell = -1, .percent = 15},
	SpellDamageItem{.artifact = 106, .spell = 17, .percent = 25},
	SpellDamageItem{.artifact = 106, .spell = 19, .percent = 20},
	SpellDamageItem{.artifact = 127, .spell = 21, .percent = 35},
	SpellDamageItem{.artifact = 127, .spell = 22, .percent = 25},
	SpellDamageItem{.artifact = 22,  .spell = 16, .percent = 30},
	SpellDamageItem{.artifact = 22,  .spell = 20, .percent = 30},
	SpellDamageItem{.artifact = 28,  .spell = 23, .percent = 30},
	SpellDamageItem{.artifact = 28,  .spell = 18, .percent = 20},
	SpellDamageItem{.artifact = 20,  .spell = 15, .percent = 25},
	SpellDamageItem{.artifact = 26,  .spell = 15, .percent = 25},
	SpellDamageItem{.artifact = 76,  .spell = -1, .percent = 4 },
	SpellDamageItem{.artifact = 77,  .spell = -1, .percent = 6 },
	SpellDamageItem{.artifact = 78,  .spell = -1, .percent = 10},
	SpellDamageItem{.artifact = 139, .spell = -1, .percent = 25},
};

template<typename Equipped, std::size_t count>
constexpr int equippedPieces(const std::array<int, count> & pieces, const Equipped & equipped)
{
	return static_cast<int>(std::ranges::count_if(pieces, equipped));
}

template<typename Equipped>
constexpr int spellSetDamage(int spell, const Equipped & equipped)
{
	const int elementalPieces = equippedPieces(elementalUnity, equipped);
	const bool light = equippedPieces(priestOfLight, equipped) == 6;
	const bool dark = equippedPieces(priestOfDarkness, equipped) == 6;
	const bool fire = std::ranges::any_of(
		std::array{11, 13, 21, 22, 26},
		[spell](int spellId)
		{
			return spellId == spell;
		}
	);
	const bool earth = spell == 18 || spell == 23 || spell == 24;
	return (equippedPieces(dragon, equipped) == 6 ? 20 : 0) + (elementalPieces >= 3 ? 10 : 0) + (elementalPieces == 4 ? 15 : 0)
		 + (fire && equippedPieces(archdevilsSuite, equipped) >= 4 ? 20 : 0) + (earth && equippedPieces(battleMageWarDress, equipped) >= 4 ? 20 : 0)
		 + (light ? (spell == 25 ? 70 : 20) : 0) + (dark ? (spell == 24 ? 70 : 20) : 0) + (equippedPieces(angelicAlliance, equipped) == 6 ? 10 : 0);
}

template<typename Equipped>
constexpr int spellArtifactDamage(int spell, const Equipped & equipped)
{
	const bool ring = equipped(139);
	int result = 0;
	for(const auto & item : spellDamageItems)
	{
		if(ring && item.artifact >= 76 && item.artifact <= 78)
			continue;
		if((item.spell == -1 || item.spell == spell) && equipped(item.artifact))
			result += item.percent;
	}
	return result;
}

using PrimaryBonus = std::array<int, 4>;

inline constexpr std::array<PrimaryBonus, 7> dragonPrimary{
	{
     {},
     {},
     {},
     {0, 0, 3, 3},
     {4, 1, 4, 4},
     {5, 5, 5, 5},
     {7, 7, 7, 7},
	 }
};
inline constexpr std::array<PrimaryBonus, 7> lightPrimary{
	{
     {},
     {},
     {},
     {0, 0, 3, 3},
     {0, 0, 3, 3},
     {2, 2, 5, 5},
     {6, 6, 9, 9},
	 }
};
inline constexpr std::array<PrimaryBonus, 7> darkPrimary{
	{
     {},
     {},
     {},
     {0, 0, 3, 3},
     {2, 0, 3, 3},
     {4, 2, 5, 5},
     {8, 6, 9, 9},
	 }
};
inline constexpr std::array<PrimaryBonus, 5> venomPrimary{
	{
     {},
     {},
     {0, 0, 0, 2},
     {2, 2, 2, 4},
     {5, 5, 5, 7},
	 }
};
inline constexpr std::array<PrimaryBonus, 6> archdevilPrimary{
	{
     {},
     {},
     {},
     {1, 1, 1, 1},
     {3, 3, 1, 1},
     {3, 3, 1, 1},
	 }
};
inline constexpr std::array<PrimaryBonus, 6> battleMagePrimary{
	{
     {},
     {},
     {},
     {2, 2, 0, 0},
     {3, 3, 1, 1},
     {5, 5, 3, 3},
	 }
};

template<typename Equipped>
constexpr PrimaryBonus primary(const Equipped & equipped)
{
	const auto dragonCount = equippedPieces(dragon, equipped);
	const auto light = equippedPieces(priestOfLight, equipped);
	const auto dark = equippedPieces(priestOfDarkness, equipped);
	const auto basilisk = equippedPieces(venom, equipped);
	const auto archdevil = equippedPieces(archdevilsSuite, equipped);
	const auto battleMage = equippedPieces(battleMageWarDress, equipped);
	const auto books = equippedPieces(wizardsKnowledge, equipped);
	const int universal = (equippedPieces(scouting, equipped) == 2 ? 1 : 0) + (equippedPieces(angelicAlliance, equipped) == 6 ? 2 : 0);
	const int titan = equipped(135) ? 1 : 0;
	PrimaryBonus result{universal + 3 * titan, universal + 3 * titan, universal + 2 * titan, universal + 2 * titan};
	for(std::size_t attribute = 0; attribute < result.size(); ++attribute)
		result[attribute] += dragonPrimary[dragonCount][attribute] + lightPrimary[light][attribute] + darkPrimary[dark][attribute]
						   + venomPrimary[basilisk][attribute] + archdevilPrimary[archdevil][attribute] + battleMagePrimary[battleMage][attribute];
	result[2] += (books >= 2 ? 3 : 0) + (books >= 3 ? 5 : 0);
	result[3] += books >= 2 ? 3 : 0;
	return result;
}
}
