#pragma once

#include "EraMapRulesModel.h"
#include "../entities/artifact/CArtifact.h"

namespace era_compat::war_machine_balance
{
inline bool enabled(const IGameInfoCallback & world)
{
	return map_rules::state(world)["sourceOptions"]["55MachineBalance"].Bool();
}

inline constexpr int goldCost = 1000;

inline bool usesPrice(const IGameInfoCallback & world, ArtifactID artifact)
{
	return (artifact == ArtifactID::BALLISTA || artifact == ArtifactID::FIRST_AID_TENT
		|| artifact == ArtifactID::AMMO_CART) && enabled(world);
}

inline int price(const IGameInfoCallback & world, const CArtifact & artifact)
{
	return usesPrice(world, artifact.getId()) ? goldCost : artifact.getPrice();
}
}
