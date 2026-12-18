#include "era/EraAdvancedClassesProgression.h"

#include <cassert>

using namespace era_compat::advanced_classes;

int main()
{
	Skills skills{};
	for(const auto index : {1, 6, 9, 10, 19, 20, 22, 23})
		skills[index] = expert;

	auto points = skillPoints(skills);
	assert(points == (Points{53, 21, 20}));
	assert(chooseClass(points, Unassigned) == Warrior);
	assert(classRank(points, Warrior) == master);
	assert(canPromote(points, Warrior, 1, expert));
	assert(!canPromote(points, Warrior, 1, master));
	assert(!canPromote(points, Warrior, 3, expert));

	for(const auto index : {1, 6, 9})
		skills[index] = master;
	points = skillPoints(skills);
	assert(points[0] == 59);
	assert(classRank(points, Warrior) == grandmaster);
	assert(canPromote(points, Warrior, 1, master));
	assert(!canPromote(points, Warrior, 1, grandmaster));
	assert(numericValue(1, master) == 65);
	assert(numericValue(1, grandmaster) == 75);

	assert(chooseClass({35, 35, 35}, Unassigned) == Druid);
	assert(chooseClass({35, 35, 35}, Warrior) == Hunter);
	assert(chooseClass({35, 35, 0}, Mage) == BattleMage);
	assert(classRank({58, 58, 0}, BattleMage) == master);
	assert(classRank({58, 34, 0}, BattleMage) == grandmaster);
	assert(classRank({34, 34, 0}, BattleMage) == 0);
	assert(heroOffset(35) == (Points{6, -4, 0}));
}
