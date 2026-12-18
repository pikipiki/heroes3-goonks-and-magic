#pragma once

#include "EraCommanderHuts.h"
#include "../../lib/mapObjectConstructors/AObjectTypeHandler.h"

namespace era_compat::commander_stones
{
inline int stone(const CGObjectInstance & object)
{
	constexpr std::array<std::string_view, 4> names{
		"wake-of-gods.commanders:opalOfMagic", "wake-of-gods.commanders:rubyOfOffense",
		"wake-of-gods.commanders:sapphireOfDefense", "wake-of-gods.commanders:emeraldOfSpeed"};
	const auto key = object.getObjectHandler()->getJsonKey();
	return std::find(names.begin(), names.end(), key) - names.begin();
}

inline std::vector<int> actions(const CCommanderInstance & commander, int index)
{
	std::vector<int> candidates;
	if(index == 0)
	{
		for(int ability = 100; ability < 100 + LIBRARY->creh->skillRequirements.size(); ++ability)
			if(!commander.specialSkills.contains(ability))
				candidates.push_back(ability);
		return candidates;
	}
	constexpr std::array<std::array<int, 2>, 3> lessons{{
		{ECommander::ATTACK, ECommander::DAMAGE}, {ECommander::DEFENSE, ECommander::HEALTH},
		{ECommander::SPEED, ECommander::SPELL_POWER}}};
	for(const auto skill : lessons.at(index - 1))
		if(commander.secondarySkills.at(skill) < ECommander::MAX_SKILL_LEVEL)
			candidates.push_back(skill);
	return candidates;
}

inline bool beforeVisit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	const auto * commander = hero.getCommander();
	if(!commander || !commander->alive || !commander->enhancedType())
		return false;
	const auto index = stone(object);
	if(index >= 4)
		return false;
	const auto candidates = actions(*commander, index);
	const auto owner = hero.getOwner();
	if(!handler.removeObject(&object, owner))
		return false;
	InfoWindow notice;
	notice.player = owner;
	if(candidates.empty())
	{
		notice.text.appendTextID("tum-era.commander.powerStone.mastered");
		handler.showInfoDialog(&notice);
		return true;
	}
	const auto choice = candidates.at(handler.getRandomGenerator().nextInt(static_cast<int>(candidates.size()) - 1));
	notice.text.appendTextID("tum-era.commander.powerStone.reward");
	commander_huts::describe(notice.text, *commander, choice);
	notice.components.emplace_back(ComponentType::CREATURE, commander->getId(), 1);
	handler.showInfoDialog(&notice);
	handler.levelUpCommander(commander, choice);
	return true;
}
}
