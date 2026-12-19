#pragma once

#include "../../lib/IGameSettings.h"
#include "../../lib/callback/GameRandomizer.h"
#include "../../lib/entities/artifact/CArtHandler.h"
#include "../../lib/entities/artifact/CArtifact.h"
#include "../../lib/era/EraBountyRules.h"
#include "../../lib/era/EraBountyState.h"
#include "../../lib/era/EraHeroSpecializations.h"
#include "../../lib/gameState/TavernHeroesPool.h"
#include "../../lib/mapObjects/CGMysteriousCave.h"
#include "../../lib/spells/CSpellHandler.h"
#include "../processors/TurnOrderProcessor.h"
#include "EraAdventureServicesCommon.h"
#include <vstd/RNG.h>

namespace era_compat::bounty
{
inline EraGameplayChange update(const IGameInfoCallback & world)
{
	EraGameplayChange packet;
	packet.system = "bountyHunting";
	packet.state = state(world);
	return packet;
}

inline std::optional<int3> spawnPosition(CGameHandler & handler)
{
	const auto & map = handler.gameState().getMap();
	if(map.width < 5 || map.height < 5)
		return std::nullopt;
	auto & random = handler.getRandomGenerator();
	for(int attempt = 0; attempt < 30; ++attempt)
	{
		const int3 center(random.nextInt(1, map.width - 2), random.nextInt(1, map.height - 2), random.nextInt(0, map.levels() - 1));
		if(!adventure_services::freeLand(map, center))
			continue;
		int available = 0;
		for(int xOffset = -1; xOffset <= 1; ++xOffset)
			for(int yOffset = -1; yOffset <= 1; ++yOffset)
				if(adventure_services::freeLand(map, center + int3(xOffset, yOffset, 0)))
					++available;
		if(available >= 7)
			return center;
	}
	return std::nullopt;
}

inline PlayerColor selectColor(const CGameState & game)
{
	if(const auto current = active(game); current.isValidPlayer())
		return current;
	for(int index = 0; index < PlayerColor::PLAYER_LIMIT_I; ++index)
	{
		const PlayerColor color(index);
		if(freeColor(game, color))
			return color;
	}
	return PlayerColor::NEUTRAL;
}

inline void activate(CGameHandler & handler, PlayerColor color)
{
	if(active(handler.gameInfo()) == color)
		return;
	auto packet = update(handler.gameInfo());
	packet.state["active"].Integer() = color.getNum();
	handler.sendAndApply(packet);
	handler.turnOrder->addPlayer(color);
}

inline const CGHeroInstance * placeHero(CGameHandler & handler, const CGHeroInstance & idle, PlayerColor owner, const int3 & position)
{
	HeroRecruited recruited;
	recruited.hid = idle.getHeroTypeID();
	recruited.tid = ObjectInstanceID::NONE;
	recruited.player = owner;
	recruited.tile = idle.convertFromVisitablePos(position);
	handler.sendAndApply(recruited);
	const auto * hero = handler.gameState().getMap().getHero(recruited.hid);
	if(hero)
	{
		CGMysteriousCave::onHeroActivated(handler, hero);
		handler.changeFogOfWar(hero->getSightCenter(), hero->getSightRadius(), owner, ETileVisibility::REVEALED);
	}
	return hero;
}

inline void army(CGameHandler & handler, const CGHeroInstance & hero, int day)
{
	auto & random = handler.getRandomGenerator();
	std::int64_t budget = static_cast<std::int64_t>(day) * 1300;
	EraGameplayChange packet = adventure_services::change(handler.gameInfo());
	std::vector<adventure_services::StackChange> stacks;
	for(int index = 0; index < 4; ++index)
	{
		auto creature = adventure_services::sourceCreature(era_bridge::bounty::sourceCreature(random.nextInt(0, 9), random.nextInt(0, 9)));
		if(!creature.hasValue())
			creature = CreatureID(0);
		const auto value = std::max<int>(1, creature.toCreature()->getFightValue());
		const auto count = std::max<std::int64_t>(1, budget / (4 - index) / value);
		budget -= count * value;
		stacks.push_back({SlotID(index), creature, static_cast<int>(count)});
	}
	adventure_services::updateArmy(packet, hero, stacks);
	handler.sendAndApply(packet);
}

inline void equipment(CGameHandler & handler, const CGHeroInstance & hero, int day)
{
	auto & random = handler.getRandomGenerator();
	const auto & world = handler.gameInfo();
	std::array<std::set<ArtifactID>, 2> artifacts;
	LIBRARY->arth->forEach(
		[&](const Artifact * artifact, bool &)
		{
			const auto * type = artifact->getId().toArtifact();
			if(!world.isAllowed(artifact->getId()))
				return;
			if(type->aClass == EArtifactClass::ART_TREASURE)
				artifacts[0].insert(artifact->getId());
			if(type->aClass == EArtifactClass::ART_MINOR)
				artifacts[1].insert(artifact->getId());
		}
	);
	for(int index = 0; index <= (day - 1) / 28; ++index)
	{
		const auto & pool = artifacts[random.nextInt(0, 1)];
		if(!pool.empty())
			handler.giveHeroNewArtifact(&hero, handler.randomizer->rollArtifact(std::set<ArtifactID>(pool)), ArtifactPosition::FIRST_AVAILABLE);
	}
}

inline void magic(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto knowledge = hero.getPrimSkillLevel(PrimarySkill::KNOWLEDGE);
	if(knowledge > 3 && !hero.hasSpellbook())
		handler.giveHeroNewArtifact(&hero, ArtifactID::SPELLBOOK, ArtifactPosition::SPELLBOOK);
	const auto & world = handler.gameInfo();
	const auto specialty = hero_specializations::specialtySpell(hero);
	std::set<SpellID> added;
	if(specialty.hasValue())
		added.insert(specialty);
	if(hero.hasSpellbook() || specialty.hasValue())
	{
		const auto maximumLevel = era_bridge::bounty::spellLevelLimit(knowledge, hero.getSecSkillLevel(SecondarySkill::WISDOM));
		std::vector<SpellID> spells;
		for(const auto spell : LIBRARY->spellh->getDefaultAllowed())
			if(spell.getNum() < 70 && world.isAllowed(spell) && spell.toSpell()->isCombat() && spell.toSpell()->getLevel() <= maximumLevel)
				spells.push_back(spell);
		if(!spells.empty())
			for(int draw = 0; draw < era_bridge::bounty::spellDraws(knowledge); ++draw)
				added.insert(spells[handler.getRandomGenerator().nextInt(0, static_cast<int>(spells.size()) - 1)]);
	}
	if(!added.empty())
		handler.changeSpells(&hero, true, added);
	handler.setManaPoints(hero.id, std::max(hero.mana, 10 * knowledge));
}

inline void spawn(CGameHandler & handler, PlayerColor current)
{
	const auto & world = handler.gameInfo();
	const auto & stored = state(world);
	const auto & map = world.gameState().getMap();
	const int day = world.getDate(Date::DAY);
	if(day < 8 || day < stored["nextDay"].Integer() || !adventure_services::human(world, current)
	   || stored["bands"].Struct().size() >= era_bridge::bounty::maxBands(map.width, map.height, map.levels()))
		return;
	auto & random = handler.getRandomGenerator();
	if(random.nextInt(1, 100) > 25)
		return;
	const auto color = selectColor(handler.gameState());
	const auto unused = handler.gameState().heroesPool->unusedHeroesFromPool();
	const auto position = color.isValidPlayer() && !unused.empty() ? spawnPosition(handler) : std::nullopt;
	if(!position)
		return;
	auto selected = unused.begin();
	std::advance(selected, random.nextInt(0, static_cast<int>(unused.size()) - 1));
	activate(handler, color);
	const auto * hero = placeHero(handler, *selected->second, color, *position);
	if(!hero)
		return;
	army(handler, *hero, day);
	handler.giveExperience(hero, 300LL * day);
	equipment(handler, *hero, day);
	magic(handler, *hero);
	auto packet = update(world);
	packet.state["nextDay"].Integer() = day + 3;
	packet.state["expires"].Integer() = day + 127;
	const auto id = std::to_string(hero->id.getNum());
	auto & band = packet.state["bands"][id];
	band["id"].Integer() = hero->id.getNum();
	band["reward"].Integer() = era_bridge::bounty::reward(day);
	band["x"].Integer() = position->x;
	band["y"].Integer() = position->y;
	band["z"].Integer() = position->z;
	for(const auto & entry : world.gameState().players)
		if(entry.first != color && entry.second.status == EPlayerStatus::INGAME)
			band["notices"][std::to_string(entry.first.getNum())].Bool() = true;
	handler.sendAndApply(packet);
}
}
