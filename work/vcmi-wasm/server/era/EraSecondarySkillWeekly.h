#pragma once

#include "../CGameHandler.h"
#include "../../lib/CPlayerState.h"
#include "../../lib/era/EraEnhancedSecondarySkills.h"
#include "../../lib/gameState/CGameState.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/mapping/CMap.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../../lib/spells/CSpellHandler.h"

namespace era_compat::secondary_skills_weekly
{
inline ResourceSet estateResources(CGameHandler & handler, JsonNode & slots, int rank)
{
	ResourceSet income;
	auto & random = handler.getRandomGenerator();
	auto & resources = slots.Vector();
	for(int index = 0; index < rank; ++index)
	{
		if(index == resources.size())
			resources.emplace_back(static_cast<int64_t>(random.nextInt(0, 5)));
		const GameResID resource(resources[index].Integer());
		const auto amount = random.nextInt(1, 2);
		income[resource] += resource == GameResID::WOOD || resource == GameResID::ORE ? 2 * amount : amount;
	}
	return income;
}

inline void awardEstates(CGameHandler & handler, const CGHeroInstance & hero, bool human, EraGameplayChange & change)
{
	const int rank = hero.getSecSkillLevel(SecondarySkill::ESTATES);
	if(!rank)
		return;

	const auto income = estateResources(handler, change.state[std::to_string(hero.getHeroTypeID().getNum())], rank);
	handler.giveResources(hero.getOwner(), income);
	if(human)
	{
		InfoWindow notice;
		notice.player = hero.getOwner();
		notice.text.appendTextID("tum-era.skill.estatesWeekly");
		notice.text.replaceRawString(hero.getNameTranslated());
		for(ResourceSet::nziterator resource(income); resource.valid(); ++resource)
			notice.components.emplace_back(ComponentType::RESOURCE, resource->resType, resource->resVal);
		handler.showInfoDialog(&notice);
	}
}

inline void teachScholar(CGameHandler & handler, const CGHeroInstance & hero, bool human)
{
	const int rank = hero.getSecSkillLevel(SecondarySkill::SCHOLAR);
	if(!rank || !hero.hasSpellbook())
		return;

	auto & random = handler.getRandomGenerator();
	if(random.nextInt(0, 99) >= era_bridge::enhanced_skills::scholarChance(rank))
		return;

	const int maximumLevel = std::min(rank + 1, hero.getSecSkillLevel(SecondarySkill::WISDOM) + 2);
	const auto & allowed = handler.gameState().getMap().allowedSpells;
	std::vector<SpellID> candidates(allowed.begin(), allowed.end());
	std::erase_if(candidates, [&](SpellID spell)
	{
		const auto * details = spell.toSpell();
		return !handler.gameInfo().isAllowed(spell) || spell.getNum() > 69 || details->getLevel() <= 0 || details->getLevel() > maximumLevel
			|| hero.spellbookContainsSpell(spell);
	});
	if(candidates.empty())
		return;

	const auto spell = candidates[random.nextInt(0, static_cast<int>(candidates.size()) - 1)];
	handler.changeSpells(&hero, true, {spell});
	if(human)
	{
		InfoWindow notice;
		notice.player = hero.getOwner();
		notice.text.appendTextID("tum-era.skill.scholarWeekly");
		notice.text.replaceRawString(hero.getNameTranslated());
		notice.components.emplace_back(ComponentType::SPELL, spell, 1);
		handler.showInfoDialog(&notice);
	}
}

inline void playerTurn(CGameHandler & handler, const PlayerState & player)
{
	const auto & world = handler.gameInfo();
	if(world.getDate(Date::DAY) <= 1 || world.getDate(Date::DAY_OF_WEEK) != 1)
		return;
	const bool estates = era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::EnhancedEstates);
	const bool scholar = era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::EnhancedScholar);
	if(!estates && !scholar)
		return;

	const auto & previous = world.gameState().getMap().eraGameplayState["enhancedEstates"];
	EraGameplayChange change;
	change.system = "enhancedEstates";
	change.state = previous;
	for(const auto * hero : player.getHeroes())
	{
		if(estates)
			awardEstates(handler, *hero, player.isHuman(), change);
		if(scholar)
			teachScholar(handler, *hero, player.isHuman());
	}
	if(change.state != previous)
		handler.sendAndApply(change);
}
}
