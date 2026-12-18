#pragma once

#include "EraFreelancerContracts.h"
#include "../../lib/era/EraCampaignWanderingRule.h"
#include "../../lib/mapObjects/CGTownInstance.h"
#include "../queries/BattleQueries.h"

namespace era_compat::freelancers
{
class ChaseBattleQuery final : public CQuery
{
	std::function<void(const BattleResult &)> continuation;
	std::optional<BattleResult> result;

public:
	ChaseBattleQuery(CGameHandler & handler, PlayerColor target, std::function<void(const BattleResult &)> complete)
		: CQuery(&handler), continuation(std::move(complete))
	{
		addPlayer(target);
	}

	bool blocksPack(const CPackForServer *) const override { return true; }

	void onExposure(QueryPtr previous) override
	{
		const auto battle = std::dynamic_pointer_cast<CBattleQuery>(previous);
		if(!battle || !battle->result)
			throw std::runtime_error("Freelancer battle ended without a result");
		result = battle->result;
		owner->popQuery(*this);
	}

	void onRemoval(PlayerColor) override
	{
		if(result)
			continuation(*result);
	}
};

inline const CGObjectInstance * destination(const IGameInfoCallback & world, const CGCreature & group, const JsonNode & contract, PlayerColor target)
{
	const auto source = group.visitablePos();
	const auto * player = world.getPlayerState(target);
	if(!player)
		return nullptr;
	const ObjectInstanceID chosen(contract["hero"].Integer());
	if(chosen != ObjectInstanceID::NONE)
		if(const auto * selected = world.getHero(chosen); selected
			&& selected->getOwner() == target && !selected->isGarrisoned() && !selected->getBoat())
			return selected;
	const CGObjectInstance * best = nullptr;
	auto distance = std::numeric_limits<int>::max();
	const auto consider = [&](const CGObjectInstance & object)
	{
		const auto position = object.visitablePos();
		const auto rank = std::abs(source.x - position.x) + std::abs(source.y - position.y);
		if(source.z == position.z && rank < distance)
		{
			best = &object;
			distance = rank;
		}
	};
	for(const auto * hero : player->getHeroes())
		if(!hero->isGarrisoned() && !hero->getBoat())
			consider(*hero);
	if(!best)
		for(const auto * town : player->getTowns())
			consider(*town);
	return best;
}

inline void fight(CGameHandler & handler, const CGCreature & group, const CGHeroInstance & hero, const std::function<void()> & resume)
{
	const auto target = hero.getOwner();
	const auto groupId = group.id;
	const auto heroId = hero.id;
	const auto finish = [&handler, groupId, heroId, target, resume](const BattleResult & result)
	{
		auto packet = change(handler.gameInfo());
		auto & groups = packet.state["freelancerGroups"].Struct();
		const auto entry = groups.find(std::to_string(groupId.getNum()));
		if(const auto * remaining = dynamic_cast<const CGCreature *>(handler.gameInfo().getObj(groupId, false)))
		{
			if(result.winner == BattleSide::DEFENDER)
				remaining->battleFinished(handler, handler.gameInfo().getHero(heroId), result);
			else
				handler.removeObject(remaining, target);
		}
		if(entry != groups.end())
		{
			if(result.winner == BattleSide::DEFENDER)
				entry->second["hero"].Integer() = ObjectInstanceID::NONE.getNum();
			else
				groups.erase(entry);
			handler.sendAndApply(packet);
		}
		resume();
	};
	handler.queries->addQuery(std::make_shared<ChaseBattleQuery>(handler, target, finish));
	group.onWanderingAttack(handler, &hero);
}

inline bool follow(CGameHandler & handler, const CGCreature & group, const CGObjectInstance & target, const std::function<void()> & resume)
{
	const auto & map = handler.gameState().getMap();
	const auto source = group.visitablePos();
	const auto goal = target.visitablePos();
	const auto route = era_campaign_wandering::findStep(map.width, map.height,
		{source.x, source.y, source.z}, {goal.x, goal.y, goal.z},
		[&map](const auto & step) { return freeLand(map, int3(step.x, step.y, step.z)); });
	if(route.code == 2 || route.code == 3)
	{
		if(const auto * hero = dynamic_cast<const CGHeroInstance *>(&target); hero && !hero->getBoat())
		{
			fight(handler, group, *hero, resume);
			return true;
		}
	}
	const int3 next(route.next.x, route.next.y, route.next.z);
	if(route.code > 0 && route.code < 6 && freeLand(map, next))
	{
		ChangeObjPos packet;
		packet.objid = group.id;
		packet.nPos = group.anchorPos() + next - source;
		packet.initiator = target.getOwner();
		handler.sendAndApply(packet);
	}
	return false;
}

inline bool beforeTurn(CGameHandler & handler, PlayerColor player, const std::function<void()> & resume)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::adventure_services::enabled(world, era_bridge::WogOption::FreelancerGuild))
		return false;
	const int day = world.getDate(Date::DAY);
	const auto contracts = state(world)["freelancerGroups"].Struct();
	for(const auto & [key, row] : contracts)
	{
		if(row["target"].Integer() != player.getNum() || row["ready"].Integer() > day || row["lastMoved"].Integer() == day)
			continue;
		const auto * group = dynamic_cast<const CGCreature *>(world.getObj(ObjectInstanceID(row["object"].Integer()), false));
		auto packet = change(world);
		auto & groups = packet.state["freelancerGroups"];
		if(!group || !enemy(world, PlayerColor(row["sponsor"].Integer()), player))
		{
			groups.Struct().erase(key);
			handler.sendAndApply(packet);
			continue;
		}
		groups[key]["lastMoved"].Integer() = day;
		handler.sendAndApply(packet);
		if(const auto * chased = destination(world, *group, row, player); chased && follow(handler, *group, *chased, resume))
			return true;
	}
	return false;
}
}
