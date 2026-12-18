#pragma once

#include "EraFreelancerContracts.h"

namespace era_compat::freelancers
{
inline void prompt(CGameHandler & handler, BlockingDialog & dialog, const std::function<void(std::optional<int32_t>)> & callback)
{
	auto query = std::make_shared<CGenericQuery>(&handler, dialog.player, callback);
	handler.queries->addQuery(query);
	dialog.queryID = query->queryID;
	handler.sendAndApply(dialog);
}

inline void confirm(CGameHandler & handler, Contract contract, Target target)
{
	BlockingDialog dialog(true, false);
	dialog.player = contract.sponsor;
	dialog.text.appendTextID("tum-era.adventure.freelancers.confirm");
	dialog.text.replaceNumber(contract.offer.gold);
	dialog.components.emplace_back(ComponentType::CREATURE, contract.offer.creature, contract.offer.amount);
	prompt(handler, dialog, [&handler, contract, target](std::optional<int32_t> reply)
	{
		if(reply.value_or(0) == 1)
			hire(handler, contract, target);
	});
}

inline void chooseTarget(CGameHandler & handler, Contract contract)
{
	const auto & world = handler.gameInfo();
	BlockingDialog dialog(true, true);
	dialog.player = contract.sponsor;
	dialog.text.appendTextID("tum-era.adventure.freelancers.target");
	std::vector<Target> targets;
	for(const auto & [color, player] : world.gameState().players)
	{
		if(!enemy(world, contract.sponsor, color))
			continue;
		targets.push_back({color});
		dialog.components.emplace_back(ComponentType::FLAG, color);
		for(const auto * hero : player.getHeroes())
		{
			if(hero->isGarrisoned())
				continue;
			targets.push_back({color, hero->id});
			dialog.components.emplace_back(ComponentType::HERO_PORTRAIT, hero->getPortraitSource());
		}
	}
	if(targets.empty())
	{
		notice(handler, contract.sponsor, "tum-era.adventure.freelancers.noTargets");
		return;
	}
	prompt(handler, dialog, [&handler, contract, targets](std::optional<int32_t> reply)
	{
		const auto selected = reply.value_or(0);
		if(selected > 0 && static_cast<std::size_t>(selected) <= targets.size())
			confirm(handler, contract, targets[selected - 1]);
	});
}

inline void chooseOffer(CGameHandler & handler, ObjectInstanceID guild, ObjectInstanceID hero, PlayerColor sponsor)
{
	fillWeeklyStock(handler);
	const auto & world = handler.gameInfo();
	const auto stock = offers(world);
	if(stock.empty())
	{
		notice(handler, sponsor, "tum-era.adventure.freelancers.empty");
		return;
	}
	BlockingDialog dialog(true, true);
	dialog.player = sponsor;
	dialog.text.appendTextID("tum-era.adventure.freelancers.stock");
	for(const auto & available : stock)
		dialog.components.emplace_back(ComponentType::CREATURE, available.creature, available.amount);
	prompt(handler, dialog, [&handler, guild, hero, sponsor, stock, offeredWeek = week(world)](std::optional<int32_t> reply)
	{
		const auto selected = reply.value_or(0);
		if(selected > 0 && static_cast<std::size_t>(selected) <= stock.size())
			chooseTarget(handler, {guild, hero, sponsor, stock[selected - 1], offeredWeek});
	});
}

inline bool visit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	const auto & world = handler.gameInfo();
	const auto sponsor = hero.getOwner();
	if(object.ID != Obj::FREELANCERS_GUILD || !era_bridge::adventure_services::enabled(world, era_bridge::WogOption::FreelancerGuild)
		|| !human(world, sponsor) || !freeLand(world.gameState().getMap(), spawnPosition(object)))
		return false;
	BlockingDialog dialog(true, true);
	dialog.player = sponsor;
	dialog.text.appendTextID("tum-era.adventure.freelancers.visit");
	dialog.components.emplace_back(ComponentType::ARTIFACT, ArtifactID(ArtifactID::decode("core:endlessBagOfGold")));
	dialog.components.emplace_back(ComponentType::ARTIFACT, ArtifactID(ArtifactID::decode("core:titansGladius")));
	prompt(handler, dialog, [&handler, guild = object.id, heroId = hero.id, sponsor](std::optional<int32_t> reply)
	{
		const auto * site = handler.gameInfo().getObj(guild);
		const auto * visitor = handler.gameInfo().getHero(heroId);
		if(!site || !visitor || visitor->getOwner() != sponsor)
			return;
		if(reply.value_or(0) == 1)
			site->onHeroVisit(handler, visitor);
		if(reply.value_or(0) == 2)
			chooseOffer(handler, guild, heroId, sponsor);
	});
	return true;
}
}
