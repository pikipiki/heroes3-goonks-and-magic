#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/entities/ResourceTypeHandler.h"
#include "../../lib/era/EraMonsterWeek.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../CGameHandler.h"

namespace era_compat::monster_week
{
inline CreatureID chooseArmyCreature(CGameHandler & handler, int maximumFightValue)
{
	auto & random = handler.getRandomGenerator();
	std::vector<const PlayerState *> players;
	for(const auto & entry : handler.gameState().players)
		if(entry.second.status == EPlayerStatus::INGAME)
			players.push_back(&entry.second);
	RandomGeneratorUtil::randomShuffle(players, random);

	for(const auto * player : players)
	{
		auto heroes = player->getHeroes();
		RandomGeneratorUtil::randomShuffle(heroes, random);
		for(const auto * hero : heroes)
		{
			std::set<CreatureID> types;
			for(const auto & slot : hero->Slots())
				if(slot.second->getType()->getFightValue() <= maximumFightValue)
					types.insert(slot.second->getId());
			if(!types.empty())
				return *RandomGeneratorUtil::nextItem(types, random);
		}
	}
	return CreatureID::NONE;
}

inline CreatureID chooseCreature(CGameHandler & handler, Kind kind, CreatureID previous)
{
	const int azureLimit = fightValueOf("core:azureDragon");
	if(kind == Army)
	{
		const auto armyCreature = chooseArmyCreature(handler, azureLimit);
		if(armyCreature.hasValue())
			return armyCreature;
	}

	const int levelLimit = kind == Initial ? 1 : 7;
	const int fightLimit = kind == Army ? fightValueOf(bloodDragonKey) - 1 : azureLimit;
	std::vector<CreatureID> candidates;
	for(const auto & creature : LIBRARY->creh->objects)
		if(creature && !creature->excludeFromRandomization && creature->getId() != previous && creature->getLevel() >= 1 && creature->getLevel() <= levelLimit
		   && creature->getFightValue() > 0 && creature->getFightValue() <= fightLimit && creature->getAdvMapAmountMax() > 0)
			candidates.push_back(creature->getId());

	return candidates.empty() ? CreatureID::NONE : *RandomGeneratorUtil::nextItem(candidates, handler.getRandomGenerator());
}

inline Kind nextKind(CGameHandler & handler, int day, int previousKind)
{
	const auto grail = handler.gameState().globalEffects.getBonusesOfType(BonusType::DEITYOFFIRE);
	if(!grail->empty())
		return Inferno;
	return !day ? Initial : previousKind >= Army ? Random : static_cast<Kind>(previousKind + 1);
}

inline int chooseSubtype(CGameHandler & handler, Kind kind, const JsonNode & previous)
{
	if(kind == Resource)
		return handler.getRandomGenerator().nextInt(0, static_cast<int>(GameResID::GOLD));
	if(kind == Inferno)
	{
		const auto grail = handler.gameState().globalEffects.getBonusesOfType(BonusType::DEITYOFFIRE);
		return grail->front()->subtype.as<CreatureID>().getNum();
	}
	const auto previousKind = previous["kind"].Integer();
	const CreatureID prior = previousKind == Random || previousKind == Army ? CreatureID(previous["subtype"].Integer()) : CreatureID::NONE;
	return chooseCreature(handler, kind, prior).getNum();
}

inline void begin(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	const int day = world.getDate(Date::DAY);
	if(!enabled(world) || (day && day % 7))
		return;
	const auto & previous = state(world);
	const auto kind = nextKind(handler, day, previous["kind"].Integer());
	const auto & forecast = previous["forecast"];
	const int subtype =
		forecast.isStruct() && forecast["kind"].Integer() == kind && kind != Inferno ? forecast["subtype"].Integer() : chooseSubtype(handler, kind, previous);
	EraGameplayChange change;
	change.system = "monsterWeek";
	change.state = previous;
	change.state.Struct().erase("forecast");
	change.state.Struct().erase("predicted");
	change.state["kind"].Integer() = kind;
	change.state["subtype"].Integer() = subtype;
	handler.sendAndApply(change);
}

inline void predict(CGameHandler & handler, const PlayerState & player)
{
	using era_bridge::WogOption;
	const auto & world = handler.gameInfo();
	if(!enabled(world) || !era_bridge::enhanced_skills::enabled(world, WogOption::EnhancedMysticism) || !player.isHuman()
	   || world.getDate(Date::DAY_OF_WEEK) != 2)
		return;
	const auto & current = state(world);
	const auto key = std::to_string(player.color.getNum());
	if(current["predicted"][key].Bool())
		return;
	const auto heroes = player.getHeroes();
	const auto mystic = std::ranges::find_if(
		heroes,
		[](const auto * hero)
		{
			return hero->getSecSkillLevel(SecondarySkill::MYSTICISM) > 0;
		}
	);
	if(mystic == heroes.end())
		return;

	EraGameplayChange packet;
	packet.system = "monsterWeek";
	packet.state = current;
	const auto kind = nextKind(handler, world.getDate(Date::DAY), current["kind"].Integer());
	auto & forecast = packet.state["forecast"];
	if(!forecast.isStruct() || forecast["kind"].Integer() != kind)
	{
		forecast["kind"].Integer() = kind;
		forecast["subtype"].Integer() = chooseSubtype(handler, kind, current);
	}
	packet.state["predicted"][key].Bool() = true;
	const auto subtype = forecast["subtype"].Integer();
	handler.sendAndApply(packet);

	InfoWindow message;
	message.player = player.color;
	message.text.appendTextID("tum-era.week.prediction");
	message.text.replaceRawString((*mystic)->getNameTranslated());
	if(kind == Resource)
	{
		const GameResID resource(subtype);
		message.text.replaceRawString(resource.toResource()->getNameTranslated());
		message.components.emplace_back(ComponentType::RESOURCE, resource, 2);
	}
	else
	{
		const CreatureID creature(subtype);
		if(!creature.hasValue())
			return;
		message.text.replaceNameSingular(creature);
		message.components.emplace_back(ComponentType::CREATURE, creature);
	}
	handler.sendAndApply(message);
}

inline std::optional<InfoWindow> notice(const IGameInfoCallback & world)
{
	if(!enabled(world) || !world.getDate(Date::DAY))
		return std::nullopt;
	const auto & week = state(world);
	InfoWindow window;
	if(week["kind"].Integer() == Resource)
	{
		const GameResID id(week["subtype"].Integer());
		window.text.appendTextID("tum-era.week.resources");
		window.text.replaceRawString(id.toResource()->getNameTranslated());
		window.components.emplace_back(ComponentType::RESOURCE, id, 2);
	}
	else
	{
		const CreatureID id(week["subtype"].Integer());
		if(!id.hasValue())
			return std::nullopt;
		window.text.appendTextID("tum-era.week.creature");
		window.text.replaceNameSingular(id);
		window.components.emplace_back(ComponentType::CREATURE, id);
	}
	return window;
}
}
