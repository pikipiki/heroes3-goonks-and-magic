#pragma once

#include <cstdint>

namespace era_bridge::neutral_artifacts
{
enum class Tier : unsigned char
{
	None,
	Treasure,
	Minor,
	Major,
	Relic,
};

constexpr Tier tier(std::int64_t gold)
{
	if(gold < 1000)
		return Tier::None;
	if(gold < 3000)
		return Tier::Treasure;
	if(gold < 12000)
		return Tier::Minor;
	if(gold < 40000)
		return Tier::Major;
	return Tier::Relic;
}

constexpr bool shouldAssign(int roll, bool alwaysJoins, bool hasArtifact)
{
	return roll >= 1 && roll <= 25 && !alwaysJoins && !hasArtifact;
}
}
