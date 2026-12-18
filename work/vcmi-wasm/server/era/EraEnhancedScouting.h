#pragma once

#include "../CGameHandler.h"
#include "../queries/CQuery.h"
#include "../queries/QueriesProcessor.h"
#include "EraTemporaryBattleArmy.h"
#include "../../lib/CCreatureHandler.h"
#include "../../lib/CPlayerState.h"
#include "../../lib/battle/BattleLayout.h"
#include "../../lib/era/EraEnhancedSecondarySkills.h"
#include "../../lib/gameState/CGameState.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/PacksForClient.h"

namespace era_compat::enhanced_scouting
{
class EncounterArmy final : public CQuery
{
	CGameHandler & handler;
	ObjectInstanceID army;
public:
	EncounterArmy(CGameHandler & game, PlayerColor owner, ObjectInstanceID armyId)
		: CQuery(&game), handler(game), army(armyId)
	{
		addPlayer(owner);
	}

	bool blocksPack(const CPackForServer *) const override { return true; }

	void onRemoval(PlayerColor) override
	{
		temporary_armies::release(handler, army);
	}
};

inline const CCreature * chooseCreature(CGameHandler & handler)
{
	const int week = (handler.gameInfo().getDate(Date::DAY) - 1) / 7 + 1;
	const int maximumLevel = week < 2 ? 2 : week < 3 ? 5 : 7;
	const auto & creatures = LIBRARY->creh->objects;
	const auto bloodDragon = std::find_if(creatures.begin(), creatures.end(), [](const auto & creature)
	{
		return creature && creature->getJsonKey() == "wake-of-gods.level8units:bloodDragon";
	});
	const int fightLimit = bloodDragon == creatures.end() ? std::numeric_limits<int>::max() : (*bloodDragon)->getFightValue();
	std::vector<const CCreature *> eligible;
	for(const auto & candidate : creatures)
		if(candidate && !candidate->excludeFromRandomization && candidate->getAdvMapAmountMax() > 0
			&& candidate->getLevel() >= 1 && candidate->getLevel() <= maximumLevel
			&& candidate->getFightValue() > 0 && candidate->getFightValue() < fightLimit)
			eligible.push_back(candidate.get());
	return eligible.empty() ? nullptr
		: eligible[handler.getRandomGenerator().nextInt(0, static_cast<int>(eligible.size()) - 1)];
}

inline void setReport(InfoWindow & report, const CGHeroInstance & hero, std::string_view event)
{
	report.player = hero.getOwner();
	report.text.appendTextID("tum-era.skill.scouting." + std::string(event));
	report.text.replaceRawString(hero.getNameTranslated());
}

inline void giveArmy(CGameHandler & handler, const CGHeroInstance & hero, const CCreature & creature, bool human, InfoWindow & report)
{
	const auto count = creature.getGrowth();
	if(!count)
		return;
	CCreatureSet recruits;
	recruits.setCreature(SlotID(0), creature.getId(), count);
	if(hero.canBeMergedWith(recruits, true))
		handler.giveCreatures(&hero, recruits);
	else if(human)
	{
		const auto army = temporary_armies::create(handler, hero.visitablePos(), {{creature.getId(), count}});
		const auto * source = dynamic_cast<const CArmedInstance *>(handler.gameInfo().getObjInstance(army));
		const auto query = std::make_shared<EncounterArmy>(handler, hero.getOwner(), army);
		handler.queries->addQuery(query);
		handler.tryJoiningArmy(source, &hero, false, true);
		handler.queries->popIfTop(query);
	}
	else
		return;

	setReport(report, hero, "recruits");
	report.components.emplace_back(ComponentType::CREATURE, creature.getId(), count);
}

inline void offerFight(CGameHandler & handler, const CGHeroInstance & hero, const CCreature & creature, bool large)
{
	const auto count = large ? creature.getAdvMapAmountMax() : creature.getAdvMapAmountMin();
	if(count <= 0)
		return;

	const auto player = hero.getOwner();
	const auto heroId = hero.id;
	const auto position = hero.visitablePos();
	const auto monster = creature.getId();
	auto reply = std::make_shared<CGenericQuery>(&handler, player,
		[&handler, player, heroId, position, monster, count](std::optional<int32_t> answer)
		{
			const auto * current = handler.gameInfo().getHero(heroId);
			if(answer.value_or(0) != 1 || !current || current->getOwner() != player || current->visitablePos() != position)
				return;
			const auto army = temporary_armies::create(handler, position, {{monster, count}});
			const auto * enemies = dynamic_cast<const CArmedInstance *>(handler.gameInfo().getObjInstance(army));
			const auto cleanup = std::make_shared<EncounterArmy>(handler, player, army);
			handler.queries->addQuery(cleanup);
			handler.startBattle(current, enemies, position, current, nullptr,
				BattleLayout::createDefaultLayout(handler.gameInfo(), current, enemies), nullptr);
			handler.queries->popIfTop(cleanup);
		});
	handler.queries->addQuery(reply);

	BlockingDialog prompt(true, false);
	prompt.player = player;
	prompt.queryID = reply->queryID;
	prompt.text.appendTextID(large ? "tum-era.skill.scouting.largeEncounter" : "tum-era.skill.scouting.smallEncounter");
	prompt.text.replaceRawString(hero.getNameTranslated());
	prompt.components.emplace_back(ComponentType::CREATURE, monster, count);
	handler.sendAndApply(prompt);
}

inline void giveResources(CGameHandler & handler, const CGHeroInstance & hero, int roll, InfoWindow & report)
{
	auto & random = handler.getRandomGenerator();
	const GameResID resource = roll == 2 ? GameResID(GameResID::GOLD) : GameResID(random.nextInt(0, 5));
	int amount = roll == 2 ? 100 * random.nextInt(1, 25) : random.nextInt(roll == 3 ? 1 : 4, roll == 3 ? 3 : 6);
	if(resource == GameResID::WOOD || resource == GameResID::ORE)
		amount *= 2;

	handler.giveResource(hero.getOwner(), resource, amount);
	setReport(report, hero, "resources");
	report.components.emplace_back(ComponentType::RESOURCE, resource, amount);
}

inline void giveFortune(CGameHandler & handler, const CGHeroInstance & hero, bool morale, InfoWindow & report)
{
	GiveBonus change(GiveBonus::ETarget::OBJECT);
	change.id = hero.id;
	change.bonus = Bonus(BonusDuration::ONE_BATTLE, morale ? BonusType::MORALE : BonusType::LUCK,
		BonusSource::SECONDARY_SKILL, 1, BonusSourceID(SecondarySkill(SecondarySkill::SCOUTING)));
	handler.giveHeroBonus(&change);
	setReport(report, hero, morale ? "morale" : "luck");
	report.components.emplace_back(morale ? ComponentType::MORALE : ComponentType::LUCK, 1);
}

inline void applyOutcome(CGameHandler & handler, const CGHeroInstance & hero, int rank, int roll, bool human)
{
	InfoWindow report;
	switch(roll)
	{
		case 1:
			handler.setManaPoints(hero.id, static_cast<int>(std::min<int64_t>(INT32_MAX, static_cast<int64_t>(hero.mana) + 20)));
			setReport(report, hero, "mana");
			report.components.emplace_back(ComponentType::MANA, 20);
			break;
		case 2:
		case 3:
		case 4:
			giveResources(handler, hero, roll, report);
			break;
		case 5:
			if(const auto * creature = chooseCreature(handler))
				giveArmy(handler, hero, *creature, human, report);
			break;
		case 6:
		case 7:
			giveFortune(handler, hero, roll == 6, report);
			break;
		case 8:
		{
			const int amount = (hero.level + handler.getRandomGenerator().nextInt(0, 20)) * 50;
			setReport(report, hero, "experience");
			report.components.emplace_back(ComponentType::EXPERIENCE, amount);
			if(human)
				handler.showInfoDialog(&report);
			handler.giveExperience(&hero, amount);
			return;
		}
		case 9:
			handler.setMovePoints(hero.id, static_cast<int>(std::min<int64_t>(INT32_MAX, static_cast<int64_t>(hero.movementPointsRemaining()) + 400)));
			setReport(report, hero, "movement");
			break;
		case 10:
			handler.changeFogOfWar(hero.visitablePos(), 16 + 3 * rank, hero.getOwner(), ETileVisibility::REVEALED);
			setReport(report, hero, "reveal");
			break;
		case 11:
		case 12:
			if(human)
				if(const auto * creature = chooseCreature(handler))
					offerFight(handler, hero, *creature, roll == 12);
			break;
	}
	if(human && !report.text.empty())
		handler.showInfoDialog(&report);
}

inline void moved(CGameHandler & handler, const CGHeroInstance & hero)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::EnhancedScouting))
		return;

	const auto rank = hero.getSecSkillLevel(SecondarySkill::SCOUTING);
	if(!rank)
		return;
	const int maximum = rank == 1 ? 1199 : rank == 2 ? 799 : 599;
	const auto roll = handler.getRandomGenerator().nextInt(0, maximum);
	if(roll == 0 || roll > 12)
		return;
	const auto * player = world.getPlayerState(hero.getOwner(), false);
	if(player)
		applyOutcome(handler, hero, rank, roll, player->isHuman());
}
}
