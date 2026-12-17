#include "../../lib/era/EraWarMachineSkillRules.h"

#include <cassert>

int main()
{
	using namespace era_bridge::war_machine_skills;
	assert(firstAidHealthBudget(12, 0, false, 1) == 13);
	assert(firstAidHealthBudget(12, 1, false, 19) == 62);
	assert(firstAidHealthBudget(12, 2, false, 19) == 93);
	assert(firstAidHealthBudget(12, 3, true, 50) == 310);
	assert(firstAidRestoredCount(10, 3, 10, 49) == 4);
	assert(firstAidRestoredCount(10, 9, 10, 49) == 1);
	assert(firstAidRestoredCount(10, 0, 10, 49) == 0);
	assert(firstAidRestoredCount(10, 10, 10, 49) == 0);
	assert(firstAidRestoredCount(10, 11, 10, 49) == 0);
	assert(firstAidRestoredCount(10, 7, 0, 49) == 0);
	assert(firstAidRestoredCount(10, 7, 10, 0) == 0);
	assert(firstAidRestoredCount(10, 7, 50, 49) == 0);
	assert(fieldCatapultCriticalChance(1, 1, 2) == 1);
	assert(fieldCatapultCriticalChance(9, 3, 2) == 14);
	assert(fieldCatapultCriticalChance(100, 3, 2) == 75);
	assert(fieldCatapultCriticalChance(100, 3, 1) == 0);
	assert(fieldCatapultCriticalChance(100, 0, 2) == 0);
	assert(fieldCatapultCriticalChance(0, 1, 2) == 0);
	return 0;
}
