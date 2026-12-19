#include "RuntimeTestInput.h"
#include "era/EraLimitedMineRules.h"

#include <cassert>

int main()
{
	namespace mines = era_bridge::limited_mines;
	assert(mines::minimumDays(runtimeInput(36), 1) == 10);
	assert(mines::minimumDays(runtimeInput(72), 1) == 20);
	assert(mines::minimumDays(runtimeInput(72), 2) == 30);
	assert(mines::minimumDays(runtimeInput(252), 1) == 70);
	assert(mines::minimumDays(runtimeInput(252), 2) == 80);
	assert(mines::minimumDays(runtimeInput(32), 1) == 10);
	assert(mines::afterDayOfProduction(runtimeInput(10)) == 9);
	assert(mines::afterDayOfProduction(runtimeInput(1)) == 0);
	assert(mines::afterDayOfProduction(runtimeInput(0)) == 0);
}
