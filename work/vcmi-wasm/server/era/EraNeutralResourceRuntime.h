#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraMithrilModel.h"
#include "../../lib/era/EraNeutralResourceRules.h"
#include "../../lib/era/EraSourceCreatureLevels.h"
#include "../../lib/era/EraWogOptions.h"
#include "../../lib/mapObjects/CGCreature.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../CGameHandler.h"
#include "EraFreelancerDialogs.h"
#include <vstd/RNG.h>

namespace era_compat::neutral_resources
{
inline const JsonNode & preferences(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["neutralResources"];
}

inline std::string preferenceKey(PlayerColor player)
{
	return std::to_string(player.getNum());
}

inline void remember(CGameHandler & handler, PlayerColor owner, bool choice, bool automatic)
{
	EraGameplayChange packet;
	packet.system = "neutralResources";
	packet.state = preferences(handler.gameInfo());
	auto & rule = packet.state[preferenceKey(owner)];
	rule["gather"].Bool() = choice;
	rule["automatic"].Bool() = automatic;
	handler.sendAndApply(packet);
}

inline ResourceSet roll(CGameHandler & handler, const CGCreature & monster, const CGHeroInstance & hero, TQuantity count, bool fled)
{
	const auto & world = handler.gameInfo();
	const auto cost = static_cast<std::int64_t>(monster.getCreature()->getRecruitCost(GameResID::GOLD));
	const auto source = era_bridge::sourceCreatureIdForLevel(monster.getCreature()->getJsonKey());
	const auto rewards = era_bridge::neutral_resources::treasure(
		{cost * count, source.value_or(-1), hero.getHeroTypeID().getNum(), fled, era_compat::mithril::enabled(world)},
		[&handler](int low, int high)
		{
			return handler.getRandomGenerator().nextInt(low, high);
		}
	);
	ResourceSet result;
	for(std::size_t index = 0; index < rewards.size(); ++index)
		if(rewards[index] > 0)
			result[GameResID(static_cast<int>(index))] = rewards[index];
	return result;
}

inline void collect(CGameHandler & handler, const CGHeroInstance & hero, const ResourceSet & reward, bool human)
{
	handler.setMovePoints(hero.id, era_bridge::neutral_resources::afterGathering(hero.movementPointsRemaining()));
	handler.giveResources(hero.getOwner(), reward);
	if(!human)
		return;
	InfoWindow notice;
	notice.player = hero.getOwner();
	notice.type = EInfoWindowMode::AUTO;
	notice.text.appendTextID("tum-era.neutralResources.collected");
	for(std::size_t index = 0; index < era_bridge::neutral_resources::Resources{}.size(); ++index)
	{
		const auto resource = GameResID(static_cast<int>(index));
		if(reward[resource] > 0)
			notice.components.emplace_back(ComponentType::RESOURCE, resource, reward[resource]);
	}
	handler.showInfoDialog(&notice);
}

inline void prompt(CGameHandler & handler, const CGHeroInstance & hero, const CGCreature & monster, const ResourceSet & reward, bool prefersGather)
{
	BlockingDialog dialog(true, true);
	dialog.player = hero.getOwner();
	dialog.text.appendTextID("tum-era.neutralResources.prompt");
	dialog.text.replaceNumber(hero.movementPointsRemaining() - era_bridge::neutral_resources::afterGathering(hero.movementPointsRemaining()));
	dialog.text.replaceRawString(monster.getCreature()->getNamePluralTranslated());
	const std::array choices{prefersGather ? "gather" : "leave", prefersGather ? "leave" : "gather", "alwaysGather", "alwaysLeave"};
	for(const auto * choice : choices)
	{
		dialog.text.appendEOL();
		dialog.text.appendNumber(dialog.components.size() + 1);
		dialog.text.appendRawString(". ");
		dialog.text.appendTextID(std::string("tum-era.neutralResources.") + choice);
		dialog.components.emplace_back(ComponentType::LEVEL, dialog.components.size() + 1);
	}
	freelancers::prompt(
		handler,
		dialog,
		[&handler, heroId = hero.id, owner = hero.getOwner(), reward, prefersGather](std::optional<int32_t> reply)
		{
			const auto answer = reply.value_or(0);
			if(answer < 1 || answer > 4)
				return;
			const auto * current = handler.gameInfo().getHero(heroId);
			if(!current || current->getOwner() != owner)
				return;
			const bool gather = answer == (prefersGather ? 1 : 2) || answer == 3;
			remember(handler, owner, gather, answer >= 3);
			if(gather)
				collect(handler, *current, reward, true);
		}
	);
}

inline void offer(CGameHandler & handler, const CGCreature & monster, const CGHeroInstance & hero, TQuantity count, bool fled)
{
	const auto & world = handler.gameInfo();
	const auto * owner = world.getPlayerState(hero.getOwner(), false);
	if(!owner || count <= 0 || (monster.sourceRewardArtifact && monster.gainedArtifact.hasValue())
	   || !era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::NeutralResources))
		return;
	const auto reward = roll(handler, monster, hero, count, fled);
	if(reward.empty())
		return;
	const auto & rule = preferences(world)[preferenceKey(hero.getOwner())];
	const bool prefersGather = rule["gather"].isNull() || rule["gather"].Bool();
	if(owner->isHuman() && !rule["automatic"].Bool())
		prompt(handler, hero, monster, reward, prefersGather);
	else if(owner->isHuman() ? prefersGather : hero.movementPointsRemaining() < 500)
		collect(handler, hero, reward, owner->isHuman());
}
}
