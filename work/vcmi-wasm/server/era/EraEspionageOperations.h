#pragma once

#include "../../lib/networkPacks/StackLocation.h"

#include "../../lib/CSkillHandler.h"
#include "../../lib/entities/ResourceTypeHandler.h"
#include "../../lib/entities/artifact/CArtifact.h"
#include "../../lib/entities/artifact/CArtifactInstance.h"
#include "../../lib/entities/building/CBuilding.h"
#include "../../lib/era/EraEspionageState.h"
#include "../../lib/mapObjects/CGTownInstance.h"
#include "../../lib/spells/CSpellHandler.h"
#include "EraAdventureServicesCommon.h"
#include <vstd/RNG.h>

namespace era_compat::espionage
{
inline void save(CGameHandler & handler, const CGHeroInstance & hero, const Spy & spy)
{
	EraGameplayChange packet;
	packet.system = "espionage";
	packet.state = state(handler.gameInfo());
	auto & row = packet.state[key(hero)];
	row["owner"].Integer() = hero.getOwner().getNum();
	row["assignment"].Integer() = static_cast<int>(spy.assignment);
	row["town"].Integer() = spy.town.getNum();
	row["departed"].Integer() = spy.departed;
	row["rank"].Integer() = spy.rank;
	row["operationsDay"].Integer() = spy.operationsDay;
	row["operations"].Integer() = spy.operations;
	handler.sendAndApply(packet);
}

inline void trainOnLevel(CGameHandler & handler, const CGHeroInstance & hero)
{
	if(eligible(handler.gameInfo(), hero) && spy(handler.gameInfo(), hero).assignment == Assignment::None)
		save(handler, hero, Spy{Assignment::Ready});
}

inline bool protectedTown(const IGameInfoCallback & world, const CGTownInstance & town)
{
	const auto * owner = world.getPlayerState(town.getOwner(), false);
	if(!owner)
		return false;
	for(const auto * hero : owner->getHeroes())
	{
		const auto assignment = spy(world, *hero);
		if(assignment.assignment == Assignment::Protecting && assignment.town == town.id)
			return true;
	}
	return false;
}

inline std::vector<SpellID> guildSpells(const CGTownInstance & town)
{
	std::vector<SpellID> result;
	for(int level = 1; level <= std::min<int>(town.mageGuildLevel(), town.spells.size()); ++level)
	{
		const auto & spells = town.spells[level - 1];
		const auto count = std::min<int>(spells.size(), town.spellsAtLevel(level, true));
		for(int index = 0; index < count; ++index)
			if(spells[index].hasValue())
				result.push_back(spells[index]);
	}
	return result;
}

inline void reportHero(InfoWindow & report, const CGHeroInstance & hero, const char * title)
{
	auto heading = MetaString::createFromTextID(title);
	heading.replaceNumber(hero.exp);
	heading.replaceRawString(hero.getNameTranslated());
	report.text.appendRawString("\n\n" + heading.toString());
	report.components.emplace_back(ComponentType::HERO_PORTRAIT, hero.getPortraitSource());
	for(const auto primary : {PrimarySkill::ATTACK, PrimarySkill::DEFENSE, PrimarySkill::SPELL_POWER, PrimarySkill::KNOWLEDGE})
		report.components.emplace_back(ComponentType::PRIM_SKILL, primary, hero.getPrimSkillLevel(primary));
	for(const auto & skill : hero.secSkills)
		report.components.emplace_back(ComponentType::SEC_SKILL, skill.first, skill.second);
	for(const auto & entry : hero.artifactsWorn)
		if(const auto * item = hero.getArt(entry.first))
			report.components.emplace_back(ComponentType::ARTIFACT, item->getTypeId());
}

inline bool report(CGameHandler & handler, const CGHeroInstance & hero, const CGTownInstance & town, int score)
{
	InfoWindow notice;
	notice.player = hero.getOwner();
	notice.text.appendTextID("tum-era.espionage.report");
	notice.text.replaceRawString(town.getNameTranslated());
	if(score <= 80 && town.getOwner().isValidPlayer())
		for(const auto resource : LIBRARY->resourceTypeHandler->getAllObjects())
			notice.components.emplace_back(ComponentType::RESOURCE, resource, handler.gameInfo().getResource(town.getOwner(), resource));
	for(const auto building : town.getBuildings())
		notice.text.appendRawString("\n" + town.getTown()->buildings.at(building)->getNameTranslated());
	for(const auto spell : guildSpells(town))
		notice.components.emplace_back(ComponentType::SPELL, spell);
	if(const auto * visitor = town.getVisitingHero())
		reportHero(notice, *visitor, "tum-era.espionage.visitingHero");
	if(const auto * garrisoned = town.getGarrisonHero())
		reportHero(notice, *garrisoned, "tum-era.espionage.garrisonHero");
	handler.showInfoDialog(&notice);
	return false;
}

inline bool steal(CGameHandler & handler, const CGHeroInstance & hero, const CGTownInstance & town, GameResID type, int rank)
{
	const auto amount = stolen(handler.gameInfo().getResource(town.getOwner(), type), rank, type == EGameResID::GOLD);
	if(amount <= 0)
		return false;
	handler.giveResource(town.getOwner(), type, -amount);
	handler.giveResource(hero.getOwner(), type, amount);
	InfoWindow notice;
	notice.player = hero.getOwner();
	notice.text.appendTextID("tum-era.espionage.stolen");
	notice.components.emplace_back(ComponentType::RESOURCE, type, amount);
	handler.showInfoDialog(&notice);
	return true;
}

inline bool sabotage(CGameHandler & handler, const CGHeroInstance & hero, const CGTownInstance & town, BuildingID building)
{
	if(!town.hasBuilt(building) || !handler.razeStructure(town.id, building))
		return false;
	InfoWindow notice;
	notice.player = hero.getOwner();
	notice.text.appendTextID("tum-era.espionage.demolished");
	notice.text.appendRawString("\n" + town.getTown()->buildings.at(building)->getNameTranslated());
	handler.showInfoDialog(&notice);
	return true;
}

inline bool dwelling(CGameHandler & handler, const CGTownInstance & town, int tier, int rank)
{
	if(tier < 0 || static_cast<std::size_t>(tier) >= town.creatures.size())
		return false;
	const int count = casualtyCount(rank, tier + 1, true);
	if(count == 0 || town.creatures[tier].first < 1)
		return false;
	SetAvailableCreatures stock;
	stock.tid = town.id;
	stock.creatures = town.creatures;
	stock.creatures[tier].first = std::max<TQuantity>(0, stock.creatures[tier].first - count);
	handler.sendAndApply(stock);
	return true;
}

inline bool garrison(CGameHandler & handler, const CGTownInstance & town, int rank)
{
	const SlotID slot(handler.getRandomGenerator().nextInt(0, 6));
	const CArmedInstance * garrison = town.getGarrisonHero() ? static_cast<const CArmedInstance *>(town.getGarrisonHero()) : &town;
	if(!garrison->hasStackAtSlot(slot))
		return false;
	const auto & stack = garrison->getStack(slot);
	const int count = casualtyCount(rank, stack.getCreature()->getLevel(), false);
	if(count == 0 || stack.getCount() < 2)
		return false;
	return handler.changeStackCount(StackLocation(garrison->id, slot), std::max<TQuantity>(1, stack.getCount() - count), ChangeValueMode::ABSOLUTE);
}

inline bool execute(CGameHandler & handler, const CGHeroInstance & hero, const CGTownInstance & town, const Spy & spy, Mission mission, int value, int score)
{
	switch(mission)
	{
		case Mission::Report:
			return report(handler, hero, town, score);
		case Mission::Resource:
			return steal(handler, hero, town, GameResID(value), spy.rank);
		case Mission::Spell:
			return handler.giveHeroNewScroll(&hero, SpellID(value), ArtifactPosition::FIRST_AVAILABLE);
		case Mission::Sabotage:
			return sabotage(handler, hero, town, BuildingID(value));
		case Mission::Garrison:
			return garrison(handler, town, spy.rank);
		case Mission::Dwelling:
			return dwelling(handler, town, value, spy.rank);
	}
	return false;
}
}
