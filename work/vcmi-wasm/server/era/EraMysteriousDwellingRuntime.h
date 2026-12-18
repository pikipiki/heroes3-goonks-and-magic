#pragma once

#include "EraAdventureServicesCommon.h"
#include "../../lib/era/EraMysteriousDwellingRules.h"

namespace era_compat::mysterious_dwelling
{
using namespace adventure_services;

inline std::string heroKey(const CGHeroInstance & hero)
{
	return std::to_string(hero.getHeroTypeID().getNum());
}

inline int price(const std::vector<StackChange> & offer)
{
	int64_t gold = 0;
	for(const auto & stack : offer)
		gold += static_cast<int64_t>(stack.count) * stack.creature.toCreature()->getRecruitCost(GameResID::GOLD);
	return static_cast<int>(std::min<int64_t>(gold, std::numeric_limits<int>::max()));
}

inline std::vector<StackChange> generate(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto * faction = nativeFaction(hero.getFactionID());
	if(!faction || !faction->town || faction->town->creatures.empty())
		return {};
	const auto caps = era_bridge::mysterious_dwelling::limits(hero.level, handler.gameInfo().getDate(Date::DAY));
	auto & random = handler.getRandomGenerator();
	std::vector<StackChange> offer;
	for(int index = 0; index < GameConstants::ARMY_SIZE; ++index)
	{
		const auto tier = random.nextInt(0, std::min<int>(caps.tier, faction->town->creatures.size() - 1));
		const bool upgraded = era_bridge::mysterious_dwelling::upgraded(caps, tier, random.nextInt(1) != 0);
		const auto creature = recruitable(*faction->town, tier, upgraded);
		if(!creature.hasValue())
			return {};
		offer.push_back({SlotID(index), creature, era_bridge::mysterious_dwelling::recruitCount(tier, upgraded)});
	}
	return offer;
}

inline void purchase(CGameHandler & handler, const CGHeroInstance & hero, const std::vector<StackChange> & offer, int gold)
{
	const auto owner = hero.getOwner();
	const auto & world = handler.gameInfo();
	const auto * player = world.getPlayerState(owner, false);
	if(!player || state(world)["dwellingVisits"][heroKey(hero)].Bool() || player->resources[GameResID::GOLD] < gold)
	{
		notice(handler, owner, "tum-era.adventure.dwelling.unavailable");
		return;
	}
	auto packet = change(world);
	packet.state["dwellingVisits"][heroKey(hero)].Bool() = true;
	updateArmy(packet, hero, offer);
	handler.sendAndApply(packet);
	handler.giveResource(owner, GameResID::GOLD, -gold);
}

inline void computerPurchase(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto & world = handler.gameInfo();
	const auto * player = world.getPlayerState(hero.getOwner(), false);
	const auto current = hero.getStackPtr(SlotID(5));
	const auto creature = current ? current->getCreatureID() : sourceCreature(handler.getRandomGenerator().nextInt(159, 173));
	if(!player || !creature.hasValue())
		return;
	auto slot = hero.getFreeSlot();
	const bool full = !slot.validSlot();
	if(full)
		slot = SlotID(5);
	const auto source = era_bridge::sourceCreatureIdForLevel(creature.toCreature()->getJsonKey());
	const auto reserve = state(world)["dwellingHumanOffer"].Bool() ? 1 : 2;
	const bool emissary = source && *source >= 160 && *source <= 163;
	const int amount = era_bridge::mysterious_dwelling::computerRecruitCount(creature.toCreature()->getBaseHitPoints(), emissary, reserve);
	const int gold = std::min<int64_t>(player->resources[GameResID::GOLD], price({{slot, creature, amount}}));
	const int64_t total = amount + (full && current ? current->getCount() : 0LL);
	purchase(handler, hero, {{slot, creature, static_cast<int>(std::min<int64_t>(total, std::numeric_limits<int>::max()))}}, gold);
}

inline void visit(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto owner = hero.getOwner();
	const auto & world = handler.gameInfo();
	if(state(world)["dwellingVisits"][heroKey(hero)].Bool())
	{
		notice(handler, owner, "tum-era.adventure.dwelling.visited");
		return;
	}
	if(!human(world, owner))
	{
		computerPurchase(handler, hero);
		return;
	}
	const auto offer = generate(handler, hero);
	if(offer.empty())
	{
		notice(handler, owner, "tum-era.adventure.dwelling.unavailable");
		return;
	}
	if(!state(world)["dwellingHumanOffer"].Bool())
	{
		auto packet = change(world);
		packet.state["dwellingHumanOffer"].Bool() = true;
		handler.sendAndApply(packet);
	}
	const int gold = price(offer);
	auto query = std::make_shared<CGenericQuery>(&handler, owner,
		[&handler, heroId = hero.id, owner, offer, gold](std::optional<int32_t> reply)
		{
			if(reply.value_or(0) == 1)
				if(const auto * current = handler.gameInfo().getHero(heroId); current && current->getOwner() == owner)
					purchase(handler, *current, offer, gold);
		});
	handler.queries->addQuery(query);
	BlockingDialog prompt(true, false);
	prompt.player = owner;
	prompt.queryID = query->queryID;
	prompt.text.appendTextID("tum-era.adventure.dwelling.offer");
	prompt.text.replaceNumber(gold);
	for(const auto & stack : offer)
		prompt.components.emplace_back(ComponentType::CREATURE, stack.creature, stack.count);
	handler.sendAndApply(prompt);
}
}
