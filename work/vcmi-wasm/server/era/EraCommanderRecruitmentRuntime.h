#pragma once

#include "../../lib/era/EraCommanderRecruitment.h"
#include "../../lib/mapObjects/army/CCommanderInstance.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../CGameHandler.h"
#include "../queries/CQuery.h"
#include "../queries/QueriesProcessor.h"

namespace era_compat::commander_recruitment
{
inline bool canPay(const IGameInfoCallback & world, const CGHeroInstance & hero)
{
	const auto * owner = world.getPlayerState(hero.getOwner(), false);
	return owner && owner->isHuman() && owner->resources[GameResID::GOLD] >= era_bridge::commander_recruitment::cost;
}

inline std::vector<CreatureID> choices(const CGHeroInstance & hero)
{
	std::vector<CreatureID> retained;
	const auto * commander = hero.getCommander();
	for(const auto key : era_bridge::enhanced_commander::creatureKeys)
	{
		const auto id = CreatureID(CreatureID::decode(std::string(key)));
		if(id.hasValue() && (!commander || !commander->alive || commander->getId() != id))
			retained.push_back(id);
	}
	return retained;
}

inline bool offer(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto & world = handler.gameInfo();
	const auto * town = hero.getVisitedTown();
	if(!town || !era_bridge::commander_recruitment::enabled(world)
		|| !era_bridge::commander_recruitment::eligible(*town, hero))
		return false;
	if(!canPay(world, hero))
	{
		InfoWindow notice;
		notice.player = hero.getOwner();
		notice.text.appendTextID("tum-era.commander.recruitment.insufficientGold");
		notice.text.replaceNumber(era_bridge::commander_recruitment::cost);
		handler.showInfoDialog(&notice);
		return true;
	}
	const auto available = choices(hero);
	if(available.empty())
		return false;
	const auto owner = hero.getOwner();
	auto query = std::make_shared<CGenericQuery>(&handler, owner,
		[&handler, heroId = hero.id, townId = town->id, owner, available](std::optional<int32_t> reply)
		{
			if(!reply || *reply <= 0 || static_cast<std::size_t>(*reply) > available.size())
				return;
			const auto * current = handler.gameInfo().getHero(heroId);
			const auto * currentTown = handler.gameInfo().getTown(townId);
			if(!current || !currentTown || current->getOwner() != owner
				|| !era_bridge::commander_recruitment::eligible(*currentTown, *current) || !canPay(handler.gameInfo(), *current))
				return;
			SetCommanderProperty change;
			change.heroid = heroId;
			change.which = SetCommanderProperty::RECRUIT_CLASS;
			change.additionalInfo = available.at(*reply - 1).getNum();
			handler.giveResource(owner, GameResID::GOLD, -era_bridge::commander_recruitment::cost);
			handler.sendAndApply(change);
		});
	handler.queries->addQuery(query);
	BlockingDialog prompt(true, true);
	prompt.player = owner;
	prompt.queryID = query->queryID;
	prompt.text.appendTextID("tum-era.commander.recruitment.offer");
	prompt.text.replaceNumber(era_bridge::commander_recruitment::cost);
	for(const auto creature : available)
		prompt.components.emplace_back(ComponentType::CREATURE, creature, 1);
	handler.sendAndApply(prompt);
	return true;
}
}
