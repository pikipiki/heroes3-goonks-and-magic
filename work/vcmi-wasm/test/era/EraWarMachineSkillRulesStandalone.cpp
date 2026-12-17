#include "../../lib/era/EraWarMachineSkillRules.h"

#include <array>
#include <cassert>
#include <tuple>

int main()
{
	using namespace era_bridge::war_machine_skills;
	const std::array budgetCases{
		std::tuple{0, false, 1,  13 },
        std::tuple{1, false, 19, 62 },
        std::tuple{2, false, 19, 93 },
        std::tuple{3, true,  50, 310}
	};
	for(const auto & [rank, cart, roll, expected] : budgetCases)
		assert(firstAidHealthBudget(12, rank, cart, roll) == expected);

	const std::array restorationCases{
		std::tuple{3,  10, 49, 4},
		std::tuple{9,  10, 49, 1},
		std::tuple{0,  10, 49, 0},
		std::tuple{10, 10, 49, 0},
		std::tuple{11, 10, 49, 0},
		std::tuple{7,  0,  49, 0},
		std::tuple{7,  10, 0,  0},
		std::tuple{7,  50, 49, 0}
	};
	for(const auto & [survivors, health, budget, expected] : restorationCases)
		assert(firstAidRestoredCount(10, survivors, health, budget) == expected);

	const std::array criticalCases{
		std::tuple{1,   1, 2, 1 },
        std::tuple{9,   3, 2, 14},
        std::tuple{100, 3, 2, 75},
        std::tuple{100, 3, 1, 0 },
        std::tuple{100, 0, 2, 0 },
        std::tuple{0,   1, 2, 0 }
	};
	for(const auto & [level, catapults, targets, expected] : criticalCases)
		assert(fieldCatapultCriticalChance(level, catapults, targets) == expected);
	return 0;
}
