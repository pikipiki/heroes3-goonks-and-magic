#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <string_view>

namespace era_bridge::enhanced_commander
{
enum class Type : std::size_t
{
	Paladin,
	Hierophant,
	TempleGuardian,
	Succubus,
	SoulEater,
	Brute,
	OgreLeader,
	Shaman,
	AstralSpirit
};

inline constexpr std::array<int, 9> startingAbilities{105, 108, 103, 114, 101, 104, 107, 113, 100};
inline constexpr std::array<std::string_view, 9> creatureKeys{
	"wake-of-gods.commanders:paladin1", "wake-of-gods.commanders:hierophant1",
	"wake-of-gods.commanders:templeGuardian1", "wake-of-gods.commanders:succubus1",
	"wake-of-gods.commanders:soulEater1", "wake-of-gods.commanders:brute1",
	"wake-of-gods.commanders:ogreLeader1", "wake-of-gods.commanders:shaman1",
	"wake-of-gods.commanders:astralSpirit1"};

struct Ranks
{
	int attack;
	int defense;
	int health;
	int damage;
	int speed;
	int magic;
};

struct Stats
{
	int attack;
	int defense;
	int health;
	int minDamage;
	int maxDamage;
	int speed;
	int magic;
	int resistance;
};

constexpr int withRank(int base, int rank)
{
	return base + base * std::clamp(rank, 0, 5) / 4;
}

constexpr Stats stats(Type type, int level, Ranks ranks)
{
	constexpr std::array<int, 6> speedBonus{0, 1, 2, 3, 4, 6};
	const auto commanderLevel = std::max(level, 1);
	const auto baseDamage = 10 + 5 * commanderLevel;
	const auto magicRank = std::clamp(ranks.magic, 0, 5);
	const auto magicPerRank = type == Type::SoulEater || type == Type::AstralSpirit ? 1 : 3;
	return {
		withRank(5 + commanderLevel / 2, ranks.attack),
		withRank(5 + commanderLevel / 2, ranks.defense),
		withRank(30 + 15 * commanderLevel, ranks.health),
		withRank(baseDamage / 2, ranks.damage),
		withRank(baseDamage, ranks.damage),
		5 + speedBonus[std::clamp(ranks.speed, 0, 5)],
		magicPerRank * (magicRank + 1),
		10 * magicRank
	};
}

constexpr int summoningPower(int rank, int magic)
{
	constexpr std::array<int, 6> weights{1, 1, 2, 9, 64, 625};
	const auto weight = weights[std::clamp(rank, 0, 5)];
	const auto normalized = (static_cast<long long>(magic) * weight + 1) / (weight + 1);
	int power = 0;
	for(auto limit = normalized * 100 / 2; limit > 35; limit /= 2)
		++power;
	return power;
}
}
