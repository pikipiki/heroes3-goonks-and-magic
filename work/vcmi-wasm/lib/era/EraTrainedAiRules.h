#pragma once

#include <array>
#include <cstddef>
#include <optional>

namespace era_bridge::trained_ai
{
enum class Attribute : unsigned char
{
	Attack,
	Defense,
	Power,
	Knowledge
};

using AttributeDraws = std::array<Attribute, 6>;

inline constexpr auto attack = Attribute::Attack;
inline constexpr auto defense = Attribute::Defense;
inline constexpr auto power = Attribute::Power;
inline constexpr auto knowledge = Attribute::Knowledge;

inline constexpr std::array originalClassDraws{
	AttributeDraws{attack,  attack,  defense, defense,   power,     knowledge},
	AttributeDraws{attack,  defense, power,   power,     knowledge, knowledge},
	AttributeDraws{attack,  defense, defense, defense,   power,     knowledge},
	AttributeDraws{defense, defense, power,   knowledge, knowledge, knowledge},
	AttributeDraws{attack,  defense, power,   power,     knowledge, knowledge},
	AttributeDraws{defense, power,   power,   knowledge, knowledge, knowledge},
	AttributeDraws{attack,  attack,  defense, defense,   power,     knowledge},
	AttributeDraws{attack,  defense, power,   power,     knowledge, knowledge},
	AttributeDraws{attack,  defense, defense, power,     power,     knowledge},
	AttributeDraws{attack,  power,   power,   knowledge, knowledge, knowledge},
	AttributeDraws{attack,  attack,  defense, defense,   power,     knowledge},
	AttributeDraws{attack,  power,   power,   power,     knowledge, knowledge},
	AttributeDraws{attack,  attack,  attack,  attack,    power,     knowledge},
	AttributeDraws{attack,  attack,  defense, power,     power,     knowledge},
	AttributeDraws{defense, defense, defense, defense,   power,     knowledge},
	AttributeDraws{defense, defense, power,   power,     knowledge, knowledge},
	AttributeDraws{attack,  attack,  attack,  defense,   power,     knowledge},
	AttributeDraws{power,   power,   power,   knowledge, knowledge, knowledge},
};

constexpr bool succeeds(int difficulty, int roll)
{
	return roll >= 0 && roll <= 3 && roll < difficulty;
}

constexpr std::optional<Attribute> attribute(int originalClass, int roll)
{
	const auto classIndex = static_cast<std::size_t>(originalClass);
	const auto drawIndex = static_cast<std::size_t>(roll);
	if(classIndex >= originalClassDraws.size() || drawIndex >= originalClassDraws.front().size())
		return std::nullopt;
	return originalClassDraws.at(classIndex).at(drawIndex);
}
}
