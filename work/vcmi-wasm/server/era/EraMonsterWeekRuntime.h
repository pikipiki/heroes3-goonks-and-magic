#pragma once

#include "../CGameHandler.h"
#include "../../lib/CPlayerState.h"
#include "../../lib/entities/ResourceTypeHandler.h"
#include "../../lib/era/EraMonsterWeek.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"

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
		if(creature && !creature->excludeFromRandomization && creature->getId() != previous
			&& creature->getLevel() >= 1 && creature->getLevel() <= levelLimit
			&& creature->getFightValue() > 0 && creature->getFightValue() <= fightLimit
			&& creature->getAdvMapAmountMax() > 0)
			candidates.push_back(creature->getId());

	return candidates.empty() ? CreatureID::NONE
		: *RandomGeneratorUtil::nextItem(candidates, handler.getRandomGenerator());
}

inline void begin(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	const int day = world.getDate(Date::DAY);
	if(!enabled(world) || (day && day % 7))
		return;

	const auto & previous = state(world);
	const auto previousKind = previous["kind"].Integer();
	auto kind = !day ? Initial : previousKind >= Army ? Random : static_cast<Kind>(previousKind + 1);
	const auto grail = handler.gameState().globalEffects.getBonusesOfType(BonusType::DEITYOFFIRE);
	if(!grail->empty())
		kind = Inferno;

	int subtype;
	if(kind == Resource)
		subtype = handler.getRandomGenerator().nextInt(0, static_cast<int>(GameResID::GOLD));
	else if(kind == Inferno)
		subtype = grail->front()->subtype.as<CreatureID>().getNum();
	else
	{
		const CreatureID prior = previousKind == Random || previousKind == Army
			? CreatureID(previous["subtype"].Integer()) : CreatureID::NONE;
		subtype = chooseCreature(handler, kind, prior).getNum();
	}

	EraGameplayChange change;
	change.system = "monsterWeek";
	change.state["kind"].Integer() = kind;
	change.state["subtype"].Integer() = subtype;
	handler.sendAndApply(change);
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
