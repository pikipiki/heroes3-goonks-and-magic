#include "RuntimeTestInput.h"
#include "era/EraTrainedAiRules.h"

#include <cassert>
#include <cstdlib>

namespace
{
namespace trained = era_bridge::trained_ai;

void checkDifficulty()
{
	for(int difficulty = 0; difficulty <= 4; ++difficulty)
	{
		int awarded = 0;
		for(int roll = 0; roll < 4; ++roll)
			awarded += static_cast<int>(trained::succeeds(runtimeInput(difficulty), roll));
		assert(awarded == difficulty);
	}
	assert(!trained::succeeds(runtimeInput(4), -1));
	assert(!trained::succeeds(runtimeInput(4), 4));
}

void checkAttribute()
{
	assert(trained::attribute(runtimeInput(0), 0) == trained::Attribute::Attack);
	assert(trained::attribute(runtimeInput(0), 3) == trained::Attribute::Defense);
	assert(trained::attribute(runtimeInput(3), 5) == trained::Attribute::Knowledge);
	assert(trained::attribute(runtimeInput(17), 0) == trained::Attribute::Power);
	assert(!trained::attribute(runtimeInput(-1), 0));
	assert(!trained::attribute(runtimeInput(18), 0));
	assert(!trained::attribute(runtimeInput(17), -1));
	assert(!trained::attribute(runtimeInput(17), 6));
}
}

int main()
try
{
	checkDifficulty();
	checkAttribute();
}
catch(...)
{
	return EXIT_FAILURE;
}
