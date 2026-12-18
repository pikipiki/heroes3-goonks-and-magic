#pragma once

#include "../../lib/era/EraCommanderArtifactRuntime.h"
#include "../../lib/era/EraWarfare.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"

namespace era_compat::commander_artifacts
{
inline void initialize(CGameHandler & handler, bool firstTurn)
{
	const auto & world = handler.gameInfo();
	if(!firstTurn || !era_bridge::commander_artifacts::enabled(&world)
		|| world.gameState().getMap().eraGameplayState["commanderArtifacts"].isStruct())
		return;
	std::vector<SecondarySkill> candidates;
	const bool warfare = era_compat::warfare::enabled(world);
	for(int index = 0; index < SecondarySkill::SKILL_SIZE; ++index)
	{
		const SecondarySkill skill(index);
		if(world.isAllowed(skill) && !(warfare && era_compat::warfare::combines(skill)))
			candidates.push_back(skill);
	}
	EraGameplayChange packet;
	packet.system = "commanderArtifacts";
	packet.state.Struct();
	auto & random = handler.getRandomGenerator();
	for(const auto & entry : era_bridge::commander_artifacts::definitions)
	{
		if(candidates.empty())
			break;
		const int strength = random.nextInt(1, 5);
		const auto picked = candidates.begin() + random.nextInt(static_cast<int>(candidates.size()) - 1);
		auto & artifact = packet.state[std::string(entry.key)];
		artifact["strength"].Integer() = strength;
		artifact["skill"].Integer() = picked->getNum();
		candidates.erase(picked);
	}
	handler.sendAndApply(packet);
}
}
