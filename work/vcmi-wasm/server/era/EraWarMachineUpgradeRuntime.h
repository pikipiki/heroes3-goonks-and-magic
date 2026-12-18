#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/era/EraWarMachineUpgradeModel.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForServer.h"
#include "../CGameHandler.h"

namespace era_compat::war_machine_upgrades
{
inline bool setParticipation(CGameHandler & game, const CGHeroInstance & hero, ArtifactID artifact, bool active)
{
	const auto & world = game.gameInfo();
	if(!enabled(world) || (!machineForArtifact(artifact) && artifact != ArtifactID::CATAPULT) || !equipped(hero, artifact))
		return false;
	if(activeInBattle(world, hero, artifact) == active)
		return true;

	EraGameplayChange packet;
	packet.system = "warMachineUpgrades";
	packet.state = state(world);
	packet.state["disabled"][std::to_string(hero.id.getNum())][std::to_string(artifact.getNum())].Bool() = !active;
	game.sendAndApply(packet);
	return true;
}

inline void recordUpgrade(CGameHandler & game, const CGTownInstance & town, const CGHeroInstance & hero, const Offer & quote, int count)
{
	EraGameplayChange packet;
	packet.system = "warMachineUpgrades";
	packet.state = state(game.gameInfo());
	packet.state["levels"][std::to_string(hero.id.getNum()) + ":" + std::to_string(quote.instance.getNum())].Integer() = quote.currentLevel + count;
	auto & usage = packet.state["towns"][std::to_string(town.id.getNum())];
	usage["day"].Integer() = game.gameInfo().getDate(Date::DAY);
	usage["count"].Integer() = era_bridge::war_machine_upgrades::dailyTownLimit - quote.remaining + count;
	game.sendAndApply(packet);
}

inline bool buyUpgrade(CGameHandler & game, const BuyArtifact & request)
{
	const auto * hero = game.gameInfo().getHero(request.hid);
	const auto * town = hero ? hero->getVisitedTown() : nullptr;
	if(!town || town->id != request.upgradeTown || town->getVisitingHero() != hero)
		return false;

	const auto quote = offer(game.gameInfo(), *town, *hero, request.aid);
	if(!quote || !quote->canUpgrade() || quote->nextLevel != request.upgradeLevel || quote->instance != request.upgradeInstance)
		return false;

	game.giveResource(hero->getOwner(), EGameResID::GOLD, -quote->price);
	recordUpgrade(game, *town, *hero, *quote, 1);
	return true;
}

inline void upgradeForAI(CGameHandler & game, const CGTownInstance & town, const CGHeroInstance * hero)
{
	if(!hero || !enabled(game.gameInfo()) || !hero->getOwner().isValidPlayer())
		return;
	const auto * player = game.gameInfo().getPlayerState(hero->getOwner());
	if(!player || player->isHuman())
		return;
	for(const auto artifact : {ArtifactID::BALLISTA, ArtifactID::FIRST_AID_TENT, ArtifactID::AMMO_CART})
	{
		const auto quote = offer(game.gameInfo(), town, *hero, artifact);
		if(!quote || !quote->heroQualified || quote->remaining <= 0)
			continue;
		const auto count = std::min(static_cast<int>(hero->level) - quote->currentLevel, quote->remaining);
		recordUpgrade(game, town, *hero, *quote, count);
	}
}
}
