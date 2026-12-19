#pragma once

#include "../../lib/callback/GameRandomizer.h"
#include "../../lib/entities/artifact/CArtHandler.h"
#include "../../lib/entities/artifact/CArtifact.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraNeutralArtifactRules.h"
#include "../../lib/era/EraWogOptions.h"
#include "../../lib/mapObjects/CGCreature.h"
#include "../CGameHandler.h"
#include <vstd/RNG.h>

namespace era_compat::neutral_artifacts
{
inline std::optional<EArtifactClass> artifactClass(const CGCreature & monster)
{
	using era_bridge::neutral_artifacts::Tier;
	const auto cost = static_cast<std::int64_t>(monster.getCreature()->getRecruitCost(GameResID::GOLD));
	switch(era_bridge::neutral_artifacts::tier(cost * monster.getStackCount(SlotID(0))))
	{
		case Tier::Treasure:
			return EArtifactClass::ART_TREASURE;
		case Tier::Minor:
			return EArtifactClass::ART_MINOR;
		case Tier::Major:
			return EArtifactClass::ART_MAJOR;
		case Tier::Relic:
			return EArtifactClass::ART_RELIC;
		case Tier::None:
			return std::nullopt;
	}
	return std::nullopt;
}

inline bool excluded(ArtifactID id)
{
	const auto & key = id.toArtifact()->getJsonKey();
	return key == "core:bootsOfSpeed" || key == "core:equestriansGloves" || key == "core:bootsOfLevitation" || key == "core:angelWings";
}

inline std::set<ArtifactID> candidates(const IGameInfoCallback & world, EArtifactClass tier)
{
	std::set<ArtifactID> pool;
	for(const auto id : world.gameState().getMap().allowedArtifact)
	{
		const auto * artifact = id.toArtifact();
		if(artifact->aClass != tier || excluded(id))
			continue;
		const auto & slots = artifact->getPossibleSlots();
		const auto heroSlots = slots.find(ArtBearer::HERO);
		const bool allowed = artifact->isCombined() ? heroSlots != slots.end() && !heroSlots->second.empty() : LIBRARY->arth->legalArtifact(id);
		if(allowed)
			pool.insert(id);
	}
	return pool;
}

inline void assign(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::NeutralArtifacts))
		return;

	for(const auto * monster : world.gameState().getMap().getObjects<CGCreature>())
	{
		const auto roll = handler.getRandomGenerator().nextInt(1, 100);
		if(!era_bridge::neutral_artifacts::shouldAssign(roll, monster->agression < 0, monster->gainedArtifact.hasValue()))
			continue;
		const auto tier = artifactClass(*monster);
		if(!tier)
			continue;

		auto pool = candidates(world, *tier);
		if(pool.empty())
			continue;
		const auto artifact = handler.randomizer->rollArtifact(std::move(pool));
		handler.setObjPropertyValue(monster->id, ObjProperty::ERA_NEUTRAL_REWARD_ARTIFACT, artifact.getNum());
	}
}
}
