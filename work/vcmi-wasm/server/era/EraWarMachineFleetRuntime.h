#pragma once

#include "../../lib/era/EraWarMachineFleets.h"
#include "../../lib/mapObjects/CGDwelling.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"

namespace era_compat::war_machine_fleets
{
inline EraGameplayChange update(const IGameInfoCallback & world)
{
	EraGameplayChange packet;
	packet.system = "warMachineFleets";
	packet.state = state(world);
	return packet;
}

inline bool buy(CGameHandler & handler, const CGHeroInstance & hero, const CGObjectInstance & vendor, ArtifactID artifact, int amount)
{
	const auto & world = handler.gameInfo();
	if(!war_machine_upgrades::machineForArtifact(artifact) || amount <= 0 || amount > stock(world, vendor, artifact))
		return false;
	const auto & type = *artifact.toArtifact();
	const auto cost = price(world, type) * amount;
	if(world.getResource(hero.getOwner(), EGameResID::GOLD) < cost)
		return false;

	auto * machine = war_machine_upgrades::equipped(hero, artifact);
	const auto previous = machine ? owned(world, *machine) : 0;
	if(previous > std::numeric_limits<int>::max() - amount)
		return false;
	if(!machine)
	{
		const auto slot = type.getPossibleSlots().at(ArtBearer::HERO).front();
		if(hero.getArt(slot) || !handler.giveHeroNewArtifact(&hero, artifact, slot))
			return false;
		machine = war_machine_upgrades::equipped(hero, artifact);
		if(!machine)
			return false;
	}

	auto packet = update(world);
	packet.state["counts"][std::to_string(machine->getId().getNum())].Integer() = previous + amount;
	packet.state["stocks"][stockKey(vendor.id, artifact)].Integer() = stock(world, vendor, artifact) - amount;
	handler.giveResource(hero.getOwner(), EGameResID::GOLD, -cost);
	handler.sendAndApply(packet);
	return true;
}

inline void refill(CGameHandler & handler, bool firstDay)
{
	const auto & world = handler.gameInfo();
	if(!enabled(world))
		return;
	auto packet = update(world);
	for(const auto * dwelling : world.gameState().getMap().getObjects<CGDwelling>())
	{
		const auto * town = dynamic_cast<const CGTownInstance *>(dwelling);
		for(const ArtifactID artifact : {ArtifactID::BALLISTA, ArtifactID::AMMO_CART, ArtifactID::FIRST_AID_TENT})
		{
			const auto key = stockKey(dwelling->id, artifact);
			if(dwelling->ID == Obj::WAR_MACHINE_FACTORY)
				packet.state["stocks"][key].Integer() = 2;
			else if(town && town->isWarMachineAvailable(artifact) && town->hasBuilt(BuildingID::VILLAGE_HALL))
				packet.state["stocks"][key].Integer() = firstDay ? 2 : std::min(stock(world, *town, artifact) + 2, 150);
		}
	}
	if(!packet.state.isStruct())
		return;
	handler.sendAndApply(packet);
}
}
