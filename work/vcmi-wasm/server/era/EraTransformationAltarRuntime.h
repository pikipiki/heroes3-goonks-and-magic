#pragma once

#include "EraAdventureServicesCommon.h"
#include "../../lib/era/EraTransformationAltarRules.h"

namespace era_compat::transformation_altar
{
using namespace adventure_services;

inline std::string objectKey(const CGObjectInstance & object)
{
	return std::to_string(object.id.getNum());
}

inline bool used(const IGameInfoCallback & world, const CGObjectInstance & object)
{
	const auto & stored = state(world)["altarWeeks"][objectKey(object)];
	return stored.isNumber() && stored.Integer() == era_bridge::transformation_altar::week(world.getDate(Date::DAY));
}

inline const CFaction * faction(int index)
{
	const auto name = era_bridge::wogTownFactions.at(index);
	return nativeFaction(FactionID(FactionID::decode(std::string(name))));
}

inline int home(const CGHeroInstance & hero)
{
	const auto * native = nativeFaction(hero.getFactionID());
	if(!native)
		return era_bridge::transformation_altar::neutral;
	const auto & types = era_bridge::wogTownFactions;
	const auto found = std::find(types.begin(), types.end(), native->getJsonKey());
	return found == types.end() ? era_bridge::transformation_altar::neutral : static_cast<int>(found - types.begin());
}

inline CreatureID neutralCreature(int tier, int roll)
{
	constexpr std::array<std::array<int, 3>, 8> roster{{
		{138, 138, 138}, {143, 143, 143}, {141, 141, 141}, {137, 137, 137},
		{170, 171, 116}, {136, 193, 117}, {168, 168, 168}, {134, 134, 134}}};
	return sourceCreature(roster.at(tier).at(roll));
}

inline CreatureID destinationCreature(int target, int tier, vstd::RNG & random)
{
	if(target == era_bridge::transformation_altar::neutral)
		return neutralCreature(tier, random.nextInt(0, 2));
	if(tier == 7)
		return sourceCreature(150 + target);
	const auto * homeTown = faction(target);
	return homeTown && homeTown->town ? recruitable(*homeTown->town, tier, false) : CreatureID::NONE;
}

inline std::vector<StackChange> conversion(CGameHandler & handler, const CGHeroInstance & hero, int requested, int mana)
{
	std::vector<StackChange> changes;
	const auto blood = sourceCreature(154);
	const auto darkness = sourceCreature(155);
	if(!blood.hasValue() || !darkness.hasValue())
		return changes;
	auto & random = handler.getRandomGenerator();
	for(const auto & [slot, stack] : hero.Slots())
	{
		const auto * creature = stack->getCreature();
		const auto id = era_bridge::sourceCreatureIdForLevel(creature->getJsonKey()).value_or(-1);
		if(!era_bridge::transformation_altar::canTransform(id, creature->getFightValue(), darkness.toCreature()->getFightValue()))
			continue;
		const auto * native = nativeFaction(creature->getFactionID());
		if((requested == -1 && (!native || !native->town)) || (requested >= 0 && native == faction(requested)))
			continue;
		const auto sourceTier = era_bridge::sourceInitialCreatureLevel(id);
		if(!sourceTier)
			continue;
		const auto tier = era_bridge::transformation_altar::convertedTier(*sourceTier, creature->getFightValue(), blood.toCreature()->getFightValue());
		const auto roll = random.nextInt(0, 100);
		const int target = roll <= mana ? requested : random.nextInt(era_bridge::transformation_altar::neutral, static_cast<int>(era_bridge::wogTownFactions.size()) - 1);
		const auto converted = destinationCreature(target, tier, random);
		if(converted.hasValue() && converted != creature->getId())
			changes.push_back({slot, converted, static_cast<int>(stack->getCount())});
	}
	return changes;
}

inline void transform(CGameHandler & handler, ObjectInstanceID altarId, ObjectInstanceID heroId, PlayerColor owner, int requested, int mana, bool computer)
{
	const auto & world = handler.gameInfo();
	const auto * object = world.getObj(altarId);
	const auto * hero = world.getHero(heroId);
	if(!hero || !object || hero->getOwner() != owner || used(world, *object) || (!computer && hero->mana < mana))
		return;
	const auto changes = conversion(handler, *hero, requested, mana);
	auto packet = change(world);
	packet.state["altarWeeks"][objectKey(*object)].Integer() = era_bridge::transformation_altar::week(world.getDate(Date::DAY));
	if(!changes.empty())
		updateArmy(packet, *hero, changes);
	handler.sendAndApply(packet);
	if(!computer && mana > 0)
		handler.setManaPoints(heroId, hero->mana - mana);
	notice(handler, owner, changes.empty() ? "tum-era.adventure.altar.noChange" : "tum-era.adventure.altar.transformed");
}

inline void pickFaction(CGameHandler & handler, ObjectInstanceID altar, ObjectInstanceID hero, PlayerColor owner, int mana)
{
	BlockingDialog prompt(true, true);
	prompt.player = owner;
	prompt.text.appendTextID("tum-era.adventure.altar.faction");
	std::vector<int> choices;
	for(int index = 0; index < era_bridge::wogTownFactions.size(); ++index)
	{
		const auto * entry = faction(index);
		const auto creature = entry && entry->town ? recruitable(*entry->town, 0, false) : CreatureID::NONE;
		if(!creature.hasValue())
			continue;
		choices.push_back(index);
		prompt.components.emplace_back(ComponentType::CREATURE, creature, 1);
	}
	if(const auto neutral = sourceCreature(138); neutral.hasValue())
	{
		choices.push_back(era_bridge::transformation_altar::neutral);
		prompt.components.emplace_back(ComponentType::CREATURE, neutral, 1);
	}
	auto query = std::make_shared<CGenericQuery>(&handler, owner,
		[&handler, altar, hero, owner, mana, choices](std::optional<int32_t> reply)
		{
			if(reply && *reply > 0 && static_cast<std::size_t>(*reply) <= choices.size())
				transform(handler, altar, hero, owner, choices.at(*reply - 1), mana, false);
		});
	handler.queries->addQuery(query);
	prompt.queryID = query->queryID;
	handler.sendAndApply(prompt);
}

inline void visit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	const auto owner = hero.getOwner();
	if(used(handler.gameInfo(), object))
	{
		notice(handler, owner, "tum-era.adventure.altar.visited");
		return;
	}
	if(!human(handler.gameInfo(), owner))
	{
		transform(handler, object.id, hero.id, owner, home(hero), 100, true);
		return;
	}
	BlockingDialog prompt(true, true);
	prompt.player = owner;
	prompt.text.appendTextID("tum-era.adventure.altar.mana");
	std::vector<int> costs;
	for(const int amount : era_bridge::transformation_altar::manaChoices(hero.mana))
		if(!vstd::contains(costs, amount))
		{
			costs.push_back(amount);
			prompt.components.emplace_back(ComponentType::MANA, -amount);
		}
	auto query = std::make_shared<CGenericQuery>(&handler, owner,
		[&handler, altar = object.id, heroId = hero.id, owner, costs](std::optional<int32_t> reply)
		{
			if(!reply || *reply <= 0 || static_cast<std::size_t>(*reply) > costs.size())
				return;
			const auto mana = costs.at(*reply - 1);
			if(mana == 0)
				transform(handler, altar, heroId, owner, 0, 0, false);
			else
				pickFaction(handler, altar, heroId, owner, mana);
		});
	handler.queries->addQuery(query);
	prompt.queryID = query->queryID;
	handler.sendAndApply(prompt);
}
}
