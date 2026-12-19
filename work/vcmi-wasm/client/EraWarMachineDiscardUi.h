#pragma once

#include "../lib/callback/CCallback.h"
#include "../lib/era/EraClassicWogOptions.h"
#include "../lib/era/EraWarMachineUpgradeModel.h"
#include "../lib/networkPacks/ArtifactLocation.h"
#include "../lib/texts/CGeneralTextHandler.h"
#include "CPlayerInterface.h"
#include "GameInstance.h"

namespace era_compat::war_machine_discard
{
inline bool confirm(CPlayerInterface & player, const CGHeroInstance & hero, ArtifactID artifact)
{
	using namespace era_compat::war_machine_upgrades;
	if(!era_bridge::classicWogOptionEnabled(*player.cb, era_bridge::WogOption::CaptureWarMachines) || !machineForArtifact(artifact))
		return false;
	const auto * instance = equipped(hero, artifact);
	if(!instance)
		return false;
	const ArtifactLocation location(hero.id, hero.getArtPos(instance));
	const auto expected = instance->getId();
	player.showYesNoDialog(
		LIBRARY->generaltexth->translate("tum-era.captureWarMachines.discard"),
		[location, expected]
		{
			const auto current = GAME->interface();
			if(!current || !current->makingTurn)
				return;
			const auto * owner = current->cb->getHero(location.artHolder);
			if(owner && owner->getOwner() == current->playerID && owner->getArtID(location.slot) == expected)
				current->cb->eraseArtifactByClient(location);
		},
		nullptr
	);
	return true;
}
}
