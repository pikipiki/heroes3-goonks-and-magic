#include "era/EraNeutralResourceRules.h"

#include <cassert>
#include <cstdlib>

namespace
{
namespace loot = era_bridge::neutral_resources;

struct TreasureCase
{
	loot::Encounter encounter;
	bool highest;
	int resource;
	loot::Gold amount;
};

constexpr std::array cases{
	TreasureCase{
				 .encounter = {.recruitmentValue = 1800, .creature = 0, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::gold,
				 .amount = 100
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 1800, .creature = 0, .hero = 0, .fled = true, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::gold,
				 .amount = 50
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 22, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::wood,
				 .amount = 9
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 22, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::gold,
				 .amount = 222
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 22, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = true,
				 .resource = loot::gold,
				 .amount = 166
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 116, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::gold,
				 .amount = 400
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 133, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::crystal,
				 .amount = 5
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 133, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = false,
				 .resource = loot::gold,
				 .amount = 222
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 133, .hero = 0, .fled = false, .mithrilEnabled = false},
				 .highest = true,
				 .resource = loot::gold,
				 .amount = 333
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 4000, .creature = 34, .hero = 0, .fled = false, .mithrilEnabled = true},
				 .highest = false,
				 .resource = loot::mithril,
				 .amount = 1
	},
	TreasureCase{
				 .encounter = {.recruitmentValue = 10000, .creature = 0, .hero = 38, .fled = false, .mithrilEnabled = false},
				 .highest = true,
				 .resource = loot::mercury,
				 .amount = 4
	},
};

void checkTreasure()
{
	for(const auto & sample : cases)
	{
		const auto choose = [&sample](int low, int high)
		{
			assert(low <= high);
			return sample.highest ? high : low;
		};
		assert(loot::treasure(sample.encounter, choose).at(sample.resource) == sample.amount);
	}
}
}

int main()
try
{
	assert(loot::heroSpecialty(38) == loot::mercury);
	assert(loot::heroSpecialty(15) == loot::gold);
	assert(loot::heroSpecialty(0) == -1);
	assert(loot::afterGathering(499) == 0);
	assert(loot::afterGathering(700) == 200);
	assert(loot::ordinaryAmount(1000000000, true) == 250);
	checkTreasure();
}
catch(...)
{
	return EXIT_FAILURE;
}
