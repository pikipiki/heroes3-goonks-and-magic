#pragma once

#include "EraWarMachineUpgradeModel.h"

namespace era_compat::war_machine_fleets
{
inline bool enabled(const IGameInfoCallback & world)
{
	return map_rules::state(world)["rules"]["73"].Bool();
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["warMachineFleets"];
}

inline std::string stockKey(ObjectInstanceID vendor, ArtifactID artifact)
{
	return std::to_string(vendor.getNum()) + ":" + std::to_string(artifact.getNum());
}

inline int stock(const IGameInfoCallback & world, const CGObjectInstance & vendor, ArtifactID artifact)
{
	const auto & stored = state(world)["stocks"][stockKey(vendor.id, artifact)];
	const auto initial = vendor.ID == Obj::WAR_MACHINE_FACTORY ? 2 : 1;
	return stored.isNull() ? initial : static_cast<int>(stored.Integer());
}

inline int owned(const IGameInfoCallback & world, const CArtifactInstance & instance)
{
	if(!enabled(world))
		return 1;
	const auto stored = state(world)["counts"][std::to_string(instance.getId().getNum())].Integer();
	return static_cast<int>(std::clamp<int64_t>(stored, 1, std::numeric_limits<int>::max()));
}

inline int price(const IGameInfoCallback & world, const CArtifact & artifact)
{
	if(!enabled(world) || !war_machine_upgrades::machineForArtifact(artifact.getId()))
		return war_machine_balance::price(world, artifact);
	return artifact.getId() == ArtifactID::BALLISTA ? 1500 : 750;
}
}
