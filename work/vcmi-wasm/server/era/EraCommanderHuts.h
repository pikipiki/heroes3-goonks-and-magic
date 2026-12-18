#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/CBonusTypeHandler.h"
#include "../../lib/CCreatureHandler.h"
#include "../../lib/IGameSettings.h"
#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/mapObjects/CRewardableObject.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/mapObjects/army/CCommanderInstance.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"
#include "../queries/CQuery.h"
#include "../queries/QueriesProcessor.h"

namespace era_compat::commander_huts
{
inline constexpr std::array<int, SecondarySkill::SKILL_SIZE> training{
	ECommander::ATTACK, 103, 112, ECommander::SPEED,
	ECommander::DAMAGE, ECommander::DEFENSE, 109, ECommander::SPELL_POWER,
	ECommander::HEALTH, 107, ECommander::ATTACK, ECommander::DAMAGE,
	113, ECommander::SPEED, 108, 114, ECommander::SPEED, 111,
	ECommander::SPELL_POWER, 106, 104, ECommander::DEFENSE,
	102, 105, ECommander::HEALTH, 101, 100, 110
};

struct Offer
{
	SecondarySkill lesson;
	int benefit;
};

inline std::string heroKey(const CGHeroInstance & hero)
{
	return std::to_string(hero.getHeroTypeID().getNum());
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["commanderHuts"];
}

inline std::optional<Offer> offer(const IGameInfoCallback & world, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	if(object.ID != Obj::WITCH_HUT || !map_rules::state(world)["rules"]["66"].Bool()
		|| !world.getSettings().getBoolean(EGameSettings::MODULE_COMMANDERS))
		return {};
	const auto * commander = hero.getCommander();
	const auto * hut = dynamic_cast<const CRewardableObject *>(&object);
	if(!commander || !commander->alive || !hut)
		return {};

	for(const auto & visit : hut->configuration.info)
	{
		if(visit.reward.secondary.empty())
			continue;
		const auto lesson = visit.reward.secondary.begin()->first;
		if(lesson.getNum() < 0 || lesson.getNum() >= training.size() || !world.isAllowed(lesson))
			return {};
		const auto benefit = training[lesson.getNum()];
		if(benefit >= 100 ? commander->specialSkills.contains(benefit)
			: commander->secondarySkills.at(benefit) >= ECommander::MAX_SKILL_LEVEL || state(world)[heroKey(hero)][std::to_string(lesson.getNum())].Bool())
			return {};
		return Offer{lesson, benefit};
	}
	return {};
}

inline void apply(CGameHandler & handler, const CGHeroInstance & hero, const Offer & lesson)
{
	handler.levelUpCommander(hero.getCommander(), lesson.benefit);
	if(lesson.benefit < 100)
	{
		EraGameplayChange packet;
		packet.system = "commanderHuts";
		packet.state = state(handler.gameInfo());
		packet.state[heroKey(hero)][std::to_string(lesson.lesson.getNum())].Bool() = true;
		handler.sendAndApply(packet);
	}
}

inline void describe(MetaString & text, const CCommanderInstance & commander, int benefit)
{
	text.appendRawString("\n\n");
	if(benefit < 100)
	{
		const auto rank = commander.secondarySkills.at(benefit) + 1;
		if(const auto enhanced = commander.enhancedSkillDescription(benefit, rank))
		{
			text.appendRawString(enhanced->toString());
			return;
		}
		constexpr std::array names{"attack", "defence", "health", "damage", "speed", "magic"};
		text.appendTextID(std::string("vcmi.commander.skill.") + names.at(benefit) + "." + std::to_string(rank));
		return;
	}
	for(const auto & bonus : commander.abilityBonuses(benefit))
	{
		text.appendRawString(bonus->type == BonusType::NONE && !bonus->description.empty()
			? bonus->description.toString() : LIBRARY->bth->bonusToString(bonus));
		text.appendRawString("\n");
	}
}

inline bool beforeVisit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero, const std::function<void()> & visit)
{
	const auto available = offer(handler.gameInfo(), object, hero);
	if(!available)
		return false;
	const auto player = hero.getOwner();
	const auto * owner = handler.gameInfo().getPlayerState(player, false);
	if(!owner)
		return false;
	if(!owner->isHuman())
	{
		apply(handler, hero, *available);
		return false;
	}

	auto query = std::make_shared<CGenericQuery>(&handler, player,
		[&handler, heroId = hero.id, objectId = object.id, player, visit](std::optional<int32_t> reply)
		{
			const auto * current = handler.gameInfo().getHero(heroId);
			const auto * hut = handler.gameInfo().getObj(objectId);
			if(reply.value_or(0) == 1 && current && hut && current->getOwner() == player)
				if(const auto lesson = offer(handler.gameInfo(), *hut, *current))
					apply(handler, *current, *lesson);
			visit();
		});
	handler.queries->addQuery(query);
	BlockingDialog prompt(true, false);
	prompt.player = player;
	prompt.queryID = query->queryID;
	prompt.text.appendTextID("tum-era.commander.hut.offer");
	describe(prompt.text, *hero.getCommander(), available->benefit);
	prompt.components.emplace_back(ComponentType::CREATURE, hero.getCommander()->getId(), 1);
	prompt.components.emplace_back(ComponentType::SEC_SKILL, available->lesson, 1);
	handler.sendAndApply(prompt);
	return true;
}
}
