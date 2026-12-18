#pragma once

#include "EraAdventureServicesCommon.h"
#include "../../lib/era/EraFreelancerRules.h"
#include "../../lib/era/EraTransformationAltarRules.h"
#include "../../lib/mapObjects/CGCreature.h"

namespace era_compat::freelancers
{
using namespace adventure_services;

struct Offer
{
	std::size_t stockIndex;
	CreatureID creature;
	int amount;
	int gold;
};

struct Target
{
	PlayerColor player;
	ObjectInstanceID hero = ObjectInstanceID::NONE;
};

struct Contract
{
	ObjectInstanceID guild;
	ObjectInstanceID hero;
	PlayerColor sponsor;
	Offer offer;
	int week;
};

inline bool enemy(const IGameInfoCallback & world, PlayerColor sponsor, PlayerColor candidate)
{
	return candidate.isValidPlayer() && world.getPlayerStatus(candidate) == EPlayerStatus::INGAME
		&& world.getPlayerRelations(sponsor, candidate) == PlayerRelations::ENEMIES;
}

inline int week(const IGameInfoCallback & world)
{
	return era_bridge::transformation_altar::week(world.getDate(Date::DAY));
}

inline void fillWeeklyStock(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	const auto & current = state(world)["freelancerWeek"];
	if(current.isNumber() && current.Integer() == week(world))
		return;
	std::vector<CreatureID> candidates;
	for(const auto & binding : era_bridge::sourceCreatureLevelBindings)
		if(era_bridge::freelancers::validSource(binding.sourceId) && era_bridge::sourceInitialCreatureLevel(binding.sourceId))
			if(const auto creature = sourceCreature(binding.sourceId); creature.hasValue() && !creature.toCreature()->special && !vstd::contains(candidates, creature))
				candidates.push_back(creature);
	auto packet = change(world);
	auto & stock = packet.state["freelancerStock"].Vector();
	stock.clear();
	while(!candidates.empty() && stock.size() < 6)
	{
		const auto chosen = handler.getRandomGenerator().nextInt(static_cast<int>(candidates.size()) - 1);
		stock.emplace_back(candidates[chosen].getNum());
		candidates.erase(candidates.begin() + chosen);
	}
	packet.state["freelancerWeek"].Integer() = week(world);
	handler.sendAndApply(packet);
}

inline std::vector<Offer> offers(const IGameInfoCallback & world)
{
	std::vector<Offer> offered;
	const auto & stock = state(world)["freelancerStock"].Vector();
	for(std::size_t index = 0; index < stock.size(); ++index)
	{
		if(!stock[index].isNumber())
			continue;
		const CreatureID creature(stock[index].Integer());
		const auto * type = creature.toCreature();
		const auto source = era_bridge::sourceCreatureLevelForKey(type->getJsonKey());
		const auto amount = era_bridge::freelancers::count(source.value_or(type->getLevel() - 1), world.getDate(Date::DAY));
		offered.push_back({index, creature, amount, era_bridge::freelancers::price(type->getRecruitCost(GameResID::GOLD), amount)});
	}
	return offered;
}

inline int3 spawnPosition(const CGObjectInstance & guild)
{
	return guild.visitablePos() + int3(-1, 1, 0);
}

inline bool contractAvailable(const IGameInfoCallback & world, const Contract & contract, const Target & target)
{
	const auto * hero = world.getHero(contract.hero);
	const auto * guild = world.getObj(contract.guild);
	if(!hero || !guild || hero->getOwner() != contract.sponsor || week(world) != contract.week
		|| !enemy(world, contract.sponsor, target.player) || !freeLand(world.gameState().getMap(), spawnPosition(*guild)))
		return false;
	const auto & stock = state(world)["freelancerStock"].Vector();
	if(contract.offer.stockIndex >= stock.size() || !stock[contract.offer.stockIndex].isNumber()
		|| stock[contract.offer.stockIndex].Integer() != contract.offer.creature.getNum())
		return false;
	if(target.hero != ObjectInstanceID::NONE)
	{
		const auto * heroTarget = world.getHero(target.hero);
		if(!heroTarget || heroTarget->getOwner() != target.player || heroTarget->isGarrisoned())
			return false;
	}
	return world.getPlayerState(contract.sponsor)->resources[GameResID::GOLD] >= contract.offer.gold;
}

inline void hire(CGameHandler & handler, const Contract & contract, const Target & target)
{
	const auto & world = handler.gameInfo();
	if(!contractAvailable(world, contract, target))
	{
		notice(handler, contract.sponsor, "tum-era.adventure.freelancers.unavailable");
		return;
	}
	const auto position = spawnPosition(*world.getObj(contract.guild));
	auto group = std::dynamic_pointer_cast<CGCreature>(handler.createNewObject(position, Obj::MONSTER, contract.offer.creature));
	if(!group)
		throw std::runtime_error("Unable to create the freelancer army");
	group->initialCharacter = CGCreature::Character::AGGRESSIVE;
	group->neverFlees = true;
	group->notGrowingTeam = false;
	group->temppower = static_cast<int64_t>(contract.offer.amount) * 1000;
	group->setCreature(SlotID(0), contract.offer.creature, contract.offer.amount);
	handler.newObject(group, contract.sponsor);

	auto packet = change(world);
	packet.state["freelancerStock"].Vector().at(contract.offer.stockIndex) = JsonNode();
	auto & row = packet.state["freelancerGroups"][std::to_string(group->id.getNum())];
	row["object"].Integer() = group->id.getNum();
	row["sponsor"].Integer() = contract.sponsor.getNum();
	row["target"].Integer() = target.player.getNum();
	row["hero"].Integer() = target.hero.getNum();
	row["ready"].Integer() = era_bridge::freelancers::readyOn(world.getDate(Date::DAY));
	handler.sendAndApply(packet);
	handler.giveResource(contract.sponsor, GameResID::GOLD, -contract.offer.gold);
	notice(handler, contract.sponsor, "tum-era.adventure.freelancers.hired");
}
}
