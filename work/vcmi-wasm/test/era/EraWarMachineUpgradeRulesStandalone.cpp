#include "../../lib/era/EraWarMachineUpgradeRules.h"

#include <array>
#include <cassert>
#include <tuple>

int main()
{
	using namespace era_bridge::war_machine_upgrades;
	const std::array machines{
		std::tuple{Machine::BALLISTA, 2500u, 1000, 250, 400},
        std::tuple{Machine::TENT,     750u,  500,  150, 225},
        std::tuple{Machine::CART,     1000u, 500,  100, 130}
	};
	for(const auto & [machine, baseCost, secondLevel, initialHealth, fourthLevelHealth] : machines)
	{
		assert(price(machine, baseCost, 2) == secondLevel);
		assert(health(machine, 1) == initialHealth);
		assert(health(machine, 4) == fourthLevelHealth);
	}

	const std::array effects{
		std::tuple{0, 1, 1, 100, 100, 25 },
        std::tuple{0, 2, 1, 120, 120, 30 },
        std::tuple{2, 4, 1, 200, 200, 150},
        std::tuple{3, 5, 3, 240, 240, 288}
	};
	for(const auto & [rank, level, tents, percent, damage, healing] : effects)
	{
		assert(efficiency(rank, level) == percent);
		assert(ballistaDamage(100, rank, level) == damage);
		assert(tentHealing(rank, level, tents) == healing);
	}
	assert(dailyTownLimit == 3);
}
