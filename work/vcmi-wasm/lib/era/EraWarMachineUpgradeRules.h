#pragma once

#include <algorithm>
#include <cstdint>
#include <limits>

namespace era_bridge::war_machine_upgrades
{
enum class Machine
{
	BALLISTA,
	TENT,
	CART
};

inline constexpr int dailyTownLimit = 3;

inline int price(Machine machine, uint32_t basePrice, int level)
{
	const int divisor = machine == Machine::BALLISTA ? 5 : machine == Machine::TENT ? 3 : 4;
	const auto cost = int64_t{basePrice} * level / divisor;
	return static_cast<int>(std::clamp<int64_t>(cost, 0, std::numeric_limits<int>::max()));
}

inline int health(Machine machine, int level)
{
	switch(machine)
	{
		case Machine::BALLISTA:
			return 200 + level * 50;
		case Machine::TENT:
			return 125 + level * 25;
		case Machine::CART:
			return 90 + level * 10;
	}
	return 0;
}

inline int efficiency(int rank, int level)
{
	return 80 + 20 * (rank + level);
}

inline int64_t ballistaDamage(int64_t damage, int rank, int level)
{
	return damage + damage * std::max(efficiency(rank, level) - 100, 0) / 100;
}

inline int tentHealing(int rank, int level, int tents)
{
	const int budget = (rank + 1) * efficiency(rank, level) / 4;
	return budget + std::max(tents - 1, 0) * budget / 10;
}
}
