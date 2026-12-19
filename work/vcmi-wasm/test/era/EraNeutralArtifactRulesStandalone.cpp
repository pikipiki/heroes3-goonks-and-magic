#include "RuntimeTestInput.h"
#include "era/EraNeutralArtifactRules.h"

#include <cassert>

int main()
{
	namespace artifacts = era_bridge::neutral_artifacts;
	assert(artifacts::tier(runtimeInput(999)) == artifacts::Tier::None);
	assert(artifacts::tier(runtimeInput(1000)) == artifacts::Tier::Treasure);
	assert(artifacts::tier(runtimeInput(2999)) == artifacts::Tier::Treasure);
	assert(artifacts::tier(runtimeInput(3000)) == artifacts::Tier::Minor);
	assert(artifacts::tier(runtimeInput(11999)) == artifacts::Tier::Minor);
	assert(artifacts::tier(runtimeInput(12000)) == artifacts::Tier::Major);
	assert(artifacts::tier(runtimeInput(39999)) == artifacts::Tier::Major);
	assert(artifacts::tier(runtimeInput(40000)) == artifacts::Tier::Relic);
	assert(!artifacts::shouldAssign(runtimeInput(0), false, false));
	assert(artifacts::shouldAssign(runtimeInput(1), false, false));
	assert(artifacts::shouldAssign(runtimeInput(25), false, false));
	assert(!artifacts::shouldAssign(runtimeInput(26), false, false));
	assert(!artifacts::shouldAssign(runtimeInput(1), true, false));
	assert(!artifacts::shouldAssign(runtimeInput(1), false, true));
}
