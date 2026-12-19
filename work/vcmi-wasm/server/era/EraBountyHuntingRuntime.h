#pragma once

#include "../../lib/networkPacks/StackLocation.h"

#include "EraBountyHuntingSpawn.h"
#include "EraFreelancerDialogs.h"

namespace era_compat::bounty
{
inline void notices(CGameHandler & handler, PlayerColor owner)
{
	const auto & world = handler.gameInfo();
	auto packet = update(world);
	const auto key = std::to_string(owner.getNum());
	bool changed = false;
	for(auto & entry : packet.state["bands"].Struct())
	{
		auto & band = entry.second;
		if(!band["notices"][key].Bool())
			continue;
		band["notices"].Struct().erase(key);
		changed = true;
		const auto * hero = world.getHero(ObjectInstanceID(band["id"].Integer()));
		if(!hero)
			continue;
		handler.changeFogOfWar(hero->visitablePos(), 3, owner, ETileVisibility::REVEALED);
		if(!adventure_services::human(world, owner))
			continue;

		InfoWindow notice;
		notice.player = owner;
		notice.text.appendTextID("tum-era.bountyHunting.notice");
		notice.text.replaceRawString(hero->getNameTranslated());
		notice.text.replaceNumber(band["reward"].Integer());
		notice.components.emplace_back(ComponentType::HERO_PORTRAIT, hero->getPortraitSource());
		for(const auto & slot : hero->Slots())
			notice.components.emplace_back(ComponentType::CREATURE, slot.second->getId(), slot.second->getCount());
		handler.showInfoDialog(&notice);
	}
	if(changed)
		handler.sendAndApply(packet);
}

inline void grow(CGameHandler & handler, const PlayerState & player)
{
	auto & random = handler.getRandomGenerator();
	ResourceSet income;
	constexpr std::array rate{2, 1, 2, 1, 1, 1, 1000};
	for(std::size_t index = 0; index < rate.size(); ++index)
		income[GameResID(index)] = rate[index];
	const auto heroes = player.getHeroes();
	for(const auto * hero : heroes)
	{
		handler.giveResources(player.color, income);
		handler.giveExperience(hero, 300);
		for(const auto & slot : hero->Slots())
		{
			const auto limit = era_bridge::bounty::growthLimit(slot.second->getCreature()->getLevel());
			const auto count = limit > 0 ? random.nextInt(0, limit) : 0;
			if(count > 0)
				handler.changeStackCount(StackLocation(hero->id, slot.first), count, ChangeValueMode::RELATIVE);
		}
		const auto & band = state(handler.gameInfo())["bands"][std::to_string(hero->id.getNum())];
		const bool hasPendingNotice = std::any_of(
			handler.gameState().players.begin(),
			handler.gameState().players.end(),
			[&](const auto & entry)
			{
				return entry.second.status == EPlayerStatus::INGAME && band["notices"][std::to_string(entry.first.getNum())].Bool();
			}
		);
		if(hasPendingNotice)
			handler.setMovePoints(hero->id, 0);
	}
}

inline void promote(CGameHandler & handler, const PlayerState & player)
{
	auto packet = update(handler.gameInfo());
	packet.state["bands"].Struct().clear();
	packet.state["active"].Integer() = PlayerColor::NEUTRAL.getNum();
	packet.state["nextDay"].Integer() = handler.gameInfo().getDate(Date::DAY) + 3;
	handler.sendAndApply(packet);
	for(const auto & entry : handler.gameState().players)
		if(entry.second.isHuman() && entry.second.status == EPlayerStatus::INGAME)
		{
			InfoWindow notice;
			notice.player = entry.first;
			notice.text.appendTextID("tum-era.bountyHunting.faction");
			notice.components.emplace_back(ComponentType::FLAG, player.color);
			handler.showInfoDialog(&notice);
		}
}

inline void reconcile(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	const auto color = active(world);
	if(!outlaw(world, color))
		return;
	const auto * player = world.getPlayerState(color, false);
	if(!player || player->status != EPlayerStatus::INGAME)
	{
		auto packet = update(world);
		packet.state["bands"].Struct().clear();
		packet.state["active"].Integer() = PlayerColor::NEUTRAL.getNum();
		handler.sendAndApply(packet);
		return;
	}
	if(!player->getTowns().empty())
	{
		promote(handler, *player);
		return;
	}
	std::set<TeamID> remaining;
	for(const auto & entry : handler.gameState().players)
		if(entry.first != color && entry.second.status == EPlayerStatus::INGAME && !entry.second.checkVanquished())
			remaining.insert(entry.second.team);
	if(remaining.size() > 1 && world.getDate(Date::DAY) < state(world)["expires"].Integer())
		return;

	for(const auto * hero : player->getHeroes())
	{
		RemoveObject removed;
		removed.objectID = hero->id;
		removed.initiator = PlayerColor::NEUTRAL;
		handler.sendAndApply(removed);
	}
	auto packet = update(world);
	packet.state["bands"].Struct().clear();
	packet.state["active"].Integer() = PlayerColor::NEUTRAL.getNum();
	handler.sendAndApply(packet);
	handler.turnOrder->removePlayer(color);
	PlayerEndsGame inactive;
	inactive.player = color;
	inactive.victoryLossCheckResult = EVictoryLossCheckResult::defeat({}, {});
	handler.sendAndApply(inactive);
	for(const auto & entry : handler.gameState().players)
		if(entry.second.isHuman() && entry.second.status == EPlayerStatus::INGAME)
			adventure_services::notice(handler, entry.first, "tum-era.bountyHunting.disbanded");
}

inline void turn(CGameHandler & handler, const PlayerState & player)
{
	if(!enabled(handler.gameInfo()))
		return;
	if(!outlaw(handler.gameInfo(), player.color) || !player.getTowns().empty())
		reconcile(handler);
	if(player.status != EPlayerStatus::INGAME)
		return;
	if(outlaw(handler.gameInfo(), player.color))
		grow(handler, player);
	else
	{
		if(player.isHuman())
			spawn(handler, player.color);
		notices(handler, player.color);
	}
}

struct Defeated
{
	HeroTypeID bandit;
	HeroTypeID portrait;
	ObjectInstanceID original;
	PlayerColor winner;
	int3 location;
	int level;
	int amount;
};

inline bool room(const IGameInfoCallback & world, PlayerColor owner)
{
	return world.getHeroCount(owner, false) < world.getSettings().getInteger(EGameSettings::HEROES_PER_PLAYER_ON_MAP_CAP)
		&& world.getHeroCount(owner, true) < world.getSettings().getInteger(EGameSettings::HEROES_PER_PLAYER_TOTAL_CAP);
}

inline std::optional<int3> recruitmentSite(const CMap & map, const int3 & position)
{
	if(adventure_services::freeLand(map, position))
		return position;
	for(const auto & neighbor : int3::getDirs())
		if(adventure_services::freeLand(map, position + neighbor))
			return position + neighbor;
	return std::nullopt;
}

inline bool recruit(CGameHandler & handler, const Defeated & defeated)
{
	const auto & world = handler.gameInfo();
	const auto * owner = world.getPlayerState(defeated.winner, false);
	if(!owner || owner->status != EPlayerStatus::INGAME || !room(world, defeated.winner))
		return false;
	const auto & map = world.gameState().getMap();
	const auto * returned = map.tryGetFromHeroPool(defeated.bandit);
	const auto site = recruitmentSite(map, defeated.location);
	if(!returned || !site)
		return false;
	const auto * hero = placeHero(handler, *returned, defeated.winner, *site);
	if(!hero)
		return false;
	if(hero->stacksCount() == 0)
	{
		const auto * faction = adventure_services::nativeFaction(hero->getFactionID());
		const auto creature = faction && faction->town ? adventure_services::recruitable(*faction->town, 0, false) : CreatureID(0);
		handler.addToSlot(StackLocation(hero->id, SlotID(0)), creature.toCreature(), 1);
	}
	handler.setMovePoints(hero->id, 0);
	return true;
}

inline void resolve(CGameHandler & handler, const Defeated & defeated, bool wantsRecruit)
{
	if(wantsRecruit && recruit(handler, defeated))
		return;
	handler.giveResource(defeated.winner, EGameResID::GOLD, defeated.amount);
}

inline void afterBattle(CGameHandler & handler, const Defeated & defeated, int victorLevel)
{
	const auto & world = handler.gameInfo();
	auto packet = update(world);
	packet.state["bands"].Struct().erase(std::to_string(defeated.original.getNum()));
	handler.sendAndApply(packet);

	if(!adventure_services::human(world, defeated.winner))
	{
		resolve(handler, defeated, defeated.level >= 15 || defeated.level > victorLevel);
		return;
	}
	if(!room(world, defeated.winner) || !recruitmentSite(world.gameState().getMap(), defeated.location))
	{
		resolve(handler, defeated, false);
		adventure_services::notice(handler, defeated.winner, "tum-era.bountyHunting.paid");
		return;
	}
	BlockingDialog dialog(true, false);
	dialog.player = defeated.winner;
	dialog.text.appendTextID("tum-era.bountyHunting.recruit");
	dialog.text.replaceNumber(defeated.amount);
	dialog.components.emplace_back(ComponentType::HERO_PORTRAIT, defeated.portrait);
	freelancers::prompt(
		handler,
		dialog,
		[&handler, defeated](std::optional<int32_t> reply)
		{
			resolve(handler, defeated, reply.value_or(0) == 1);
		}
	);
}
}
