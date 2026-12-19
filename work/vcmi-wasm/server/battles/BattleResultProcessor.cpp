/*
 * BattleResultProcessor.cpp, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#include "StdInc.h"
#include "../era/EraKarmicBattleRuntime.h"
#include "../era/EraBountyHuntingRuntime.h"
#include "../era/EraEspionageOperations.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../era/EraHeroSpecializationBattle.h"
#include "../era/EraAdvancedClassesRewards.h"
#include "../era/EraSpellTrainingRuntime.h"
#include "../era/EraAdvancedCommanderClassRuntime.h"
#include "../era/EraAdvancedCombatRuntime.h"
#include "../era/EraAdvancedClassSetRewards.h"
#include "../era/EraSecondarySkillBattle.h"
#include "../era/SourceCampaignProcessor.h"
#include "../era/EraHenchmanRuntime.h"
#include "../era/EraConfluxTomeRuntime.h"
#include "../../lib/bonuses/BonusParameters.h"
#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/era/EraWarMachineSkillRules.h"
#include "BattleResultProcessor.h"
#include "../../lib/era/EraFirstAidMagic.h"
#include "../era/EraWarMachineFleetRuntime.h"
#include "../era/EraOblivionRuntime.h"
#include "../era/EraHorn266Runtime.h"
#include "battle/BattleInfo.h"

#include "../CGameHandler.h"
#include "../TurnTimerHandler.h"
#include "../processors/HeroPoolProcessor.h"
#include "../queries/QueriesProcessor.h"
#include "../queries/BattleQueries.h"

#include "../../lib/GameLibrary.h"
#include "../../lib/CStack.h"
#include "../../lib/CPlayerState.h"
#include "../../lib/IGameSettings.h"
#include "../../lib/battle/SideInBattle.h"
#include "../../lib/entities/artifact/ArtifactUtils.h"
#include "../../lib/entities/artifact/CArtifact.h"
#include "../../lib/entities/artifact/CArtifactFittingSet.h"
#include "../../lib/gameState/CGameState.h"
#include "../../lib/mapping/CMap.h"
#include "../../lib/mapObjects/CGTownInstance.h"
#include "../../lib/mapObjects/CGMysteriousCave.h"
#include "../../lib/networkPacks/PacksForClientBattle.h"
#include "../../lib/spells/CSpellHandler.h"

#include <boost/lexical_cast.hpp>

BattleResultProcessor::BattleResultProcessor(CGameHandler * gameHandler)
	: gameHandler(gameHandler)
{
}

CasualtiesAfterBattle::CasualtiesAfterBattle(const CBattleInfoCallback & battle, BattleSide sideInBattle):
	army(battle.battleGetArmyObject(sideInBattle))
{
	heroWithDeadCommander = ObjectInstanceID();

	PlayerColor color = battle.sideToPlayer(sideInBattle);

	auto allStacks = battle.battleGetStacksIf([color](const CStack * stack){

        // Source BU:E may capture an original army stack after failed BU:S.
        // 463DDC clears all original slots; SUMMON then prevents reinsertion
        // only when that side has a hero (463E39..4B).
        const bool hornOriginal=era_compat::sourceHorn266ZeroBase(*stack)
            && stack->unitSlot().getNum()>=0 && stack->unitSlot().getNum()<7;
        if(stack->summoned && !hornOriginal)return false;

        // Source463E61..68 excludes overland slot-1 independently of SUMMON.
        // Only persistence uses this marker; slain units still award XP.
        if(stack->hasBonusOfType(BonusType::ERA_SOURCE_UNOWNED_STACK))
            return false;

		if(stack->unitOwner() != color) //remove only our stacks
			return false;

		if (stack->isTurret())
			return false;

		return true;
	});

	for(const CStack * stConst : allStacks)
	{
		// Use const cast - in order to call non-const "takeResurrected" for proper calculation of casualties
		// TODO: better solution
		auto * st = const_cast<CStack*>(stConst);

		logGlobal->debug("Calculating casualties for %s", st->nodeName());

        if(st->summoned && era_compat::sourceHorn266ZeroBase(*st)
            && st->unitSlot().getNum()>=0 && st->unitSlot().getNum()<7
            && dynamic_cast<const CGHeroInstance *>(army))
        {
            newStackCounts.emplace_back(StackLocation(army->id,st->unitSlot()),0);
            continue;
        }
		st->health.takeResurrected();

		if(st->unitSlot() == SlotID::WAR_MACHINES_SLOT)
		{
			auto warMachine = st->unitType()->warMachine;

			if(warMachine == ArtifactID::NONE)
			{
				logGlobal->error("Invalid creature in war machine virtual slot. Stack: %s", st->nodeName());
			}
			//catapult artifact remain even if "creature" killed in siege
			else if(warMachine != ArtifactID::CATAPULT)
			{
				if(const auto * hero = dynamic_cast<const CGHeroInstance *>(army))
				{
					const auto & world = *static_cast<const CArtifactSet &>(*hero).getCallback();
					const auto * instance = era_compat::war_machine_upgrades::equipped(*hero, warMachine);
					const bool protectedTent = warMachine == ArtifactID::FIRST_AID_TENT
						&& era_compat::first_aid_magic::enabled(world)
						&& era_compat::first_aid_magic::specialist(*hero);
					if(instance)
					{
						const auto count = era_compat::war_machine_fleets::owned(world, *instance);
						const int remaining = std::clamp<int>(st->getCount(), protectedTent ? 1 : 0, count);
						if(remaining != count && era_compat::war_machine_fleets::enabled(world))
							remainingWarMachines.emplace_back(instance->getId(), remaining);
						if(remaining == 0)
							removedWarMachines.emplace_back(hero->id, hero->getArtPos(warMachine, true));
					}
				}
				else if(st->getCount() <= 0)
					logGlobal->error("War machine in army without hero");
			}
		}
		else if(st->unitSlot() == SlotID::SUMMONED_SLOT_PLACEHOLDER)
		{
            const auto sourceSlot=st->getBonus(Selector::type()(BonusType::ERA_SOURCE_NON_ELEMENTAL_SUMMON));
            if(sourceSlot && sourceSlot->parameters)
            {
                const int slot=sourceSlot->parameters->toNumber();
                if(slot<0 || slot>=7)throw std::runtime_error("ERA Demonology: invalid original corpse slot");
                if(st->alive() && st->getCount()>0)
                    sourceConvertedSlots[slot]={st->creatureId(),st->getCount()};
                else
                    newStackCounts.emplace_back(StackLocation(army->id,SlotID(slot)),0);
                continue;
            }
			if(st->alive() && st->getCount() > 0)
			{
				logGlobal->debug("Permanently summoned %d units.", st->getCount());
				const CreatureID summonedType = st->creatureId();
				summoned[summonedType] += st->getCount();
			}
		}
		else if(st->unitSlot() == SlotID::COMMANDER_SLOT_PLACEHOLDER)
		{
			if (nullptr == st->base)
			{
				logGlobal->error("Stack with no base in commander slot. Stack: %s", st->nodeName());
			}
			else
			{
				auto c = dynamic_cast <const CCommanderInstance *>(st->base);
				if(c)
				{
					auto h = dynamic_cast <const CGHeroInstance *>(army);
					if(h && h->getCommander() == c && (st->getCount() == 0 || !st->alive()))
					{
						logGlobal->debug("Commander is dead.");
						heroWithDeadCommander = army->id; //TODO: unify commander handling
					}
				}
				else
					logGlobal->error("Stack with invalid instance in commander slot. Stack: %s", st->nodeName());
			}
		}
		else if(st->unitSlot()==SlotID::HENCHMAN_SLOT_PLACEHOLDER)
		{
			// The companion's persistent living state is applied separately.
		}
		else if(st->base && !army->slotEmpty(st->unitSlot()))
		{
			logGlobal->debug("Count: %d; base count: %d", st->getCount(), army->getStackCount(st->unitSlot()));
			if(st->getCount() == 0 || !st->alive())
			{
				logGlobal->debug("Stack has been destroyed.");
				StackLocation sl(army->id, st->unitSlot());
				newStackCounts.push_back(TStackAndItsNewCount(sl, 0));
			}
			else if(st->getCount() != army->getStackCount(st->unitSlot()))
			{
				logGlobal->debug("Stack size changed: %d -> %d units.", army->getStackCount(st->unitSlot()), st->getCount());
				StackLocation sl(army->id, st->unitSlot());
				newStackCounts.push_back(TStackAndItsNewCount(sl, st->getCount()));
			}
		}
		else
		{
			logGlobal->warn("Unable to process stack: %s", st->nodeName());
		}
	}
}

void CasualtiesAfterBattle::updateArmy(CGameHandler *gh)
{
	if (gh->gameInfo().getObjInstance(army->id) == nullptr)
		throw std::runtime_error("Object " + army->getObjectName() + " is not on the map!");

	for (const auto & ncount : newStackCounts)
	{
		if (ncount.second > 0)
			gh->changeStackCount(ncount.first, ncount.second, ChangeValueMode::ABSOLUTE);
		else
			gh->eraseStack(ncount.first, true);
	}
    for(const auto & converted:sourceConvertedSlots)
    {
        const SlotID slot(converted.first);
        const StackLocation location(army->id,slot);
        if(!army->slotEmpty(slot))gh->eraseStack(location,true);
        gh->insertNewStack(location,converted.second.first.toCreature(),converted.second.second);
    }
	for (auto summoned_iter : summoned)
	{
		SlotID slot = army->getSlotFor(summoned_iter.first);
		if (slot.validSlot())
		{
			StackLocation location(army->id, slot);
			gh->addToSlot(location, summoned_iter.first.toCreature(), summoned_iter.second);
		}
		else
		{
			//even if it will be possible to summon anything permanently it should be checked for free slot
			//necromancy is handled separately
			gh->complain("No free slot to put summoned creature");
		}
	}
	if(!remainingWarMachines.empty())
	{
		auto packet = era_compat::war_machine_fleets::update(gh->gameInfo());
		for(const auto & [instance, count] : remainingWarMachines)
		{
			const auto key = std::to_string(instance.getNum());
			if(count > 0)
				packet.state["counts"][key].Integer() = count;
			else
				packet.state["counts"].Struct().erase(key);
		}
		gh->sendAndApply(packet);
	}
	for (auto al : removedWarMachines)
	{
		gh->removeArtifact(al);
	}
	if (heroWithDeadCommander != ObjectInstanceID())
	{
		SetCommanderProperty scp;
		scp.heroid = heroWithDeadCommander;
		scp.which = SetCommanderProperty::ALIVE;
		scp.amount = 0;
		gh->sendAndApply(scp);
	}
}

FinishingBattleHelper::FinishingBattleHelper(const CBattleInfoCallback & info, const BattleResult & result, int remainingBattleQueriesCount)
{
	const auto attackerHero = info.getBattle()->getSideHero(BattleSide::ATTACKER);
	const auto defenderHero = info.getBattle()->getSideHero(BattleSide::DEFENDER);
	if (result.winner == BattleSide::ATTACKER)
	{
		winnerId = attackerHero ? attackerHero->id : ObjectInstanceID::NONE;
		loserId = defenderHero ? defenderHero->id : ObjectInstanceID::NONE;
		victor = info.getBattle()->getSidePlayer(BattleSide::ATTACKER);
		loser = info.getBattle()->getSidePlayer(BattleSide::DEFENDER);
	}
	else
	{
		winnerId = defenderHero ? defenderHero->id : ObjectInstanceID::NONE;
		loserId = attackerHero ? attackerHero->id : ObjectInstanceID::NONE;
		victor = info.getBattle()->getSidePlayer(BattleSide::DEFENDER);
		loser = info.getBattle()->getSidePlayer(BattleSide::ATTACKER);
	}

	winnerSide = result.winner;

	this->remainingBattleQueriesCount = remainingBattleQueriesCount;
}

void BattleResultProcessor::endBattle(const CBattleInfoCallback & battle)
{
	auto const & giveExp = [&battle](BattleResult &r)
	{
		if (r.winner == BattleSide::NONE)
		{
			// draw
			return;
		}
		r.exp[BattleSide::ATTACKER] = 0;
		r.exp[BattleSide::DEFENDER] = 0;
		for (auto i = r.casualties[battle.otherSide(r.winner)].begin(); i!=r.casualties[battle.otherSide(r.winner)].end(); i++)
		{
			r.exp[r.winner] += i->first.toCreature()->valOfBonuses(BonusType::STACK_HEALTH) * i->second;
		}
	};

	LOG_TRACE(logGlobal);

	auto * battleResult = battleResults.at(battle.getBattle()->getBattleID()).get();
	const auto * heroAttacker = battle.battleGetFightingHero(BattleSide::ATTACKER);
	const auto * heroDefender = battle.battleGetFightingHero(BattleSide::DEFENDER);

	//Fill BattleResult structure with exp info
	giveExp(*battleResult);

	if (battleResult->result == EBattleResult::NORMAL) // give 500 exp for defeating hero, unless he escaped
	{
		if(heroAttacker)
			battleResult->exp[BattleSide::DEFENDER] += 500;
		if(heroDefender)
			battleResult->exp[BattleSide::ATTACKER] += 500;
	}

	// Give 500 exp to winner if a town was conquered during the battle
	const auto * defendedTown = battle.battleGetDefendedTown();
	if (defendedTown && battleResult->winner == BattleSide::ATTACKER)
		battleResult->exp[BattleSide::ATTACKER] += 500;

	if(heroAttacker)
		battleResult->exp[BattleSide::ATTACKER] = heroAttacker->calculateXp(battleResult->exp[BattleSide::ATTACKER]);//scholar skill
	if(heroDefender)
		battleResult->exp[BattleSide::DEFENDER] = heroDefender->calculateXp(battleResult->exp[BattleSide::DEFENDER]);

	auto battleQuery = std::dynamic_pointer_cast<CBattleQuery>(gameHandler->queries->topQuery(battle.sideToPlayer(BattleSide::ATTACKER)));
	if(!battleQuery)
		battleQuery = std::dynamic_pointer_cast<CBattleQuery>(gameHandler->queries->topQuery(battle.sideToPlayer(BattleSide::DEFENDER)));
	if (!battleQuery)
	{
		logGlobal->error("Cannot find battle query!");
		gameHandler->complain("Player " + boost::lexical_cast<std::string>(battle.sideToPlayer(BattleSide::ATTACKER)) + " has no battle query at the top!");
		return;
	}

	battleQuery->result = std::make_optional(*battleResult);

	//Check how many battle gameHandler->queries were created (number of players blocked by battle)
	const int queriedPlayers = battleQuery ? boost::count(gameHandler->queries->allQueries(), battleQuery) : 0;

	assert(finishingBattles.count(battle.getBattle()->getBattleID()) == 0);
	finishingBattles[battle.getBattle()->getBattleID()] = std::make_unique<FinishingBattleHelper>(battle, *battleResult, queriedPlayers);

	// in battles against neutrals, 1st player can ask to replay battle manually
	const auto * attackerPlayer = gameHandler->gameInfo().getPlayerState(battle.getBattle()->getSidePlayer(BattleSide::ATTACKER));
	const auto * defenderPlayer = gameHandler->gameInfo().getPlayerState(battle.getBattle()->getSidePlayer(BattleSide::DEFENDER));
	bool isAttackerHuman = attackerPlayer && attackerPlayer->isHuman();
	bool isDefenderHuman = defenderPlayer && defenderPlayer->isHuman();
	bool onlyOnePlayerHuman = isAttackerHuman != isDefenderHuman;
	// in battles against neutrals attacker can ask to replay battle manually, additionally in battles against AI player human side can also ask for replay
	if(onlyOnePlayerHuman)
	{
		auto battleDialogQuery = std::make_shared<CBattleDialogQuery>(gameHandler, battle.getBattle(), battleQuery->result);
		battleResult->queryID = battleDialogQuery->queryID;
		gameHandler->queries->addQuery(battleDialogQuery);
	}
	else
		battleResult->queryID = QueryID::NONE;

	//set same battle result for all gameHandler->queries
	for(auto q : gameHandler->queries->allQueries())
	{
		auto otherBattleQuery = std::dynamic_pointer_cast<CBattleQuery>(q);
		if(otherBattleQuery && otherBattleQuery->battleID == battle.getBattle()->getBattleID())
			otherBattleQuery->result = battleQuery->result;
	}

	gameHandler->turnTimerHandler->onBattleEnd(battle.getBattle()->getBattleID());
	gameHandler->sendAndApply(*battleResult);

	if (battleResult->queryID == QueryID::NONE)
		endBattleConfirm(battle);
}

void BattleResultProcessor::endBattleConfirm(const CBattleInfoCallback & battle)
{
 const auto * attacker=battle.battleGetFightingHero(BattleSide::ATTACKER);
 const auto * defender=battle.battleGetFightingHero(BattleSide::DEFENDER);
 if(gameHandler->sourceCampaigns->battleEvent(1,battle.battleGetArmyObject(BattleSide::ATTACKER)->id,battle.battleGetArmyObject(BattleSide::DEFENDER)->id,
  attacker?attacker->id:ObjectInstanceID::NONE,defender?defender->id:ObjectInstanceID::NONE,
  [this,battleID=battle.getBattle()->getBattleID()](){const auto * current=gameHandler->gameState().getBattle(battleID);assert(current);endBattleConfirmPrepared(*current);}))return;
 endBattleConfirmPrepared(battle);
}

static void applyEnhancedFirstAid(CGameHandler & gameHandler, CasualtiesAfterBattle & casualties)
{
	const auto * hero = dynamic_cast<const CGHeroInstance *>(casualties.army);
	if(!hero || !hero->hasArt(ArtifactID::FIRST_AID_TENT, true))
		return;

	const auto tentSlot = hero->getArtPos(ArtifactID::FIRST_AID_TENT);
	if(std::any_of(casualties.removedWarMachines.begin(), casualties.removedWarMachines.end(),
		[tentSlot](const auto & location) { return location.slot == tentSlot; }))
		return;

	using namespace era_bridge::war_machine_skills;
	auto & random = gameHandler.getRandomGenerator();
	const auto budget = firstAidHealthBudget(hero->level, hero->getSecSkillLevel(SecondarySkill::FIRST_AID),
		hero->hasArt(ArtifactID::AMMO_CART, true), random.nextInt(1, 50));
	const auto firstSlot = random.nextInt(armySlotCount - 1);
	for(int offset = 0; offset < armySlotCount; ++offset)
	{
		const SlotID slot((firstSlot + offset) % armySlotCount);
		auto entry = std::find_if(casualties.newStackCounts.begin(), casualties.newStackCounts.end(),
			[slot](const auto & change) { return change.first.slot == slot; });
		if(entry == casualties.newStackCounts.end() || casualties.sourceConvertedSlots.count(slot.getNum()) != 0)
			continue;
		const auto restored = firstAidRestoredCount(hero->getStackCount(slot), entry->second,
			hero->getCreature(slot)->getMaxHealth(), budget);
		if(restored > 0)
		{
			entry->second += restored;
			break;
		}
	}
}

void BattleResultProcessor::endBattleConfirmPrepared(const CBattleInfoCallback & battle)
{
	auto battleQuery = std::dynamic_pointer_cast<CBattleQuery>(gameHandler->queries->topQuery(battle.sideToPlayer(BattleSide::ATTACKER)));
	if(!battleQuery)
		battleQuery = std::dynamic_pointer_cast<CBattleQuery>(gameHandler->queries->topQuery(battle.sideToPlayer(BattleSide::DEFENDER)));
	if(!battleQuery)
	{
		logGlobal->trace("No battle query, battle end was confirmed by another player");
		return;
	}

	const auto * battleResult = battleResults.at(battle.getBattle()->getBattleID()).get();
	const auto * finishingBattle = finishingBattles.at(battle.getBattle()->getBattleID()).get();

	//calculate casualties before deleting battle
	CasualtiesAfterBattle cab1(battle, BattleSide::ATTACKER);
	CasualtiesAfterBattle cab2(battle, BattleSide::DEFENDER);

	if(!finishingBattle->isDraw() && battleResult->result == EBattleResult::NORMAL
		&& era_compat::map_rules::state(gameHandler->gameInfo())["rules"]["204"].Bool())
		applyEnhancedFirstAid(*gameHandler, finishingBattle->winnerSide == BattleSide::ATTACKER ? cab1 : cab2);

	cab1.updateArmy(gameHandler);
	cab2.updateArmy(gameHandler); //take casualties after battle is deleted

	if(era_compat::hero_specializations::enabled(gameHandler->gameInfo()))
		era_compat::hero_specializations::applyMana(*gameHandler, battle, true);
	era_compat::secondary_skills_battle::changeMysticismMana(*gameHandler, battle, true);
	const auto attackerHero = battle.battleGetFightingHero(BattleSide::ATTACKER);
	const auto defenderHero = battle.battleGetFightingHero(BattleSide::DEFENDER);
    // Old battle saves have no placement snapshot: retain their previous
    // end-of-battle baseline rather than inventing historical experience.
    const auto * liveBattle=gameHandler->gameState().getBattle(battle.getBattle()->getBattleID());
    const std::array<int64_t,2> henchmanHeroExperience=liveBattle->henchmanExperienceCaptured
        ?liveBattle->henchmanHeroExperience
        :std::array<int64_t,2>{{attackerHero?int64_t(attackerHero->exp):0,defenderHero?int64_t(defenderHero->exp):0}};

	//give exp
	if(!finishingBattle->isDraw() && battleResult->exp[finishingBattle->winnerSide])
	{
		const auto winnerHero = battle.battleGetFightingHero(finishingBattle->winnerSide);

		gameHandler->giveStackExperience(battle.battleGetArmyObject(finishingBattle->winnerSide), battleResult->exp[finishingBattle->winnerSide]);
		if (winnerHero)
			gameHandler->giveExperience(winnerHero, battleResult->exp[finishingBattle->winnerSide]);
	}

	era_compat::karmic_battles::finish(*gameHandler, battle, *battleResult);

	if(!finishingBattle->isDraw() && finishingBattle->winnerSide==BattleSide::ATTACKER && attackerHero && !defenderHero)
		CGMysteriousCave::grantNeutralLoot(*gameHandler,attackerHero);

    era_compat::henchmen::finishBattle(*gameHandler,battle,henchmanHeroExperience);

	// Add statistics
	if(!finishingBattle->isDraw())
	{
		const CGHeroInstance * loserHero = battle.battleGetFightingHero(CBattleInfoEssentials::otherSide(finishingBattle->winnerSide));
		const CGHeroInstance * strongestHero = nullptr;

		if (loserHero != nullptr && finishingBattle->victor.isValidPlayer())
		{
			for(auto & hero : gameHandler->gameState().getPlayerState(finishingBattle->loser)->getHeroes())
				if(!strongestHero || hero->exp > strongestHero->exp)
					strongestHero = hero;
			if(strongestHero && strongestHero->id == finishingBattle->loserId && strongestHero->level > 5)
				gameHandler->statistics->getPlayerAccumulator(finishingBattle->victor).lastDefeatedStrongestHeroDay = gameHandler->gameState().getDate(Date::DAY);
		}
	}

	auto attackerPlayer = battle.sideToPlayer(BattleSide::ATTACKER);
	auto defenderPlayer = battle.sideToPlayer(BattleSide::DEFENDER);
	auto isAttackerNeutral = attackerPlayer == PlayerColor::NEUTRAL;
	auto isDefenderNeutral = defenderPlayer == PlayerColor::NEUTRAL;

	if(isAttackerNeutral || isDefenderNeutral)
	{
		if(!isAttackerNeutral)
			gameHandler->statistics->getPlayerAccumulator(attackerPlayer).numBattlesNeutral++;
		if(!isDefenderNeutral)
			gameHandler->statistics->getPlayerAccumulator(defenderPlayer).numBattlesNeutral++;
		if(!finishingBattle->isDraw())
		{
			auto winnerPlayer = battle.sideToPlayer(finishingBattle->winnerSide);
			auto isWinnerNeutral = winnerPlayer == PlayerColor::NEUTRAL;
			if (!isWinnerNeutral)
				gameHandler->statistics->getPlayerAccumulator(winnerPlayer).numWinBattlesNeutral++;
		}
	}
	else
	{
		gameHandler->statistics->getPlayerAccumulator(attackerPlayer).numBattlesPlayer++;
		gameHandler->statistics->getPlayerAccumulator(defenderPlayer).numBattlesPlayer++;
		if(!finishingBattle->isDraw())
		{
			auto winnerPlayer = battle.sideToPlayer(finishingBattle->winnerSide);
			gameHandler->statistics->getPlayerAccumulator(winnerPlayer).numWinBattlesPlayer++;
		}
	}

	BattleResultAccepted raccepted;
	raccepted.battleID = battle.getBattle()->getBattleID();
	raccepted.heroResult[BattleSide::ATTACKER].heroID = attackerHero ? attackerHero->id : ObjectInstanceID::NONE;
	raccepted.heroResult[BattleSide::DEFENDER].heroID = defenderHero ? defenderHero->id : ObjectInstanceID::NONE;
	raccepted.heroResult[BattleSide::ATTACKER].armyID = battle.battleGetArmyObject(BattleSide::ATTACKER)->id;
	raccepted.heroResult[BattleSide::DEFENDER].armyID = battle.battleGetArmyObject(BattleSide::DEFENDER)->id;
	raccepted.heroResult[BattleSide::ATTACKER].exp = battleResult->exp[BattleSide::ATTACKER];
	raccepted.heroResult[BattleSide::DEFENDER].exp = battleResult->exp[BattleSide::DEFENDER];
	raccepted.winnerSide = finishingBattle->winnerSide;
    carryEraOblivionResult(*gameHandler,battle,finishingBattle->isDraw()?nullptr:
        battle.getBattle()->getSideHero(finishingBattle->winnerSide));
    carryEraHorn266Result(*gameHandler,battle,finishingBattle->isDraw()?nullptr:
        battle.getBattle()->getSideHero(finishingBattle->winnerSide));
	gameHandler->sendAndApply(raccepted);

	gameHandler->queries->popIfTop(battleQuery); // Workaround to remove battle query for AI case. TODO Think of a cleaner solution.
	//--> continuation (battleFinalize) occurs after level-up gameHandler->queries are handled or on removing query
}

void BattleResultProcessor::battleFinalize(const BattleID & battleID, const BattleResult & result)
{
	LOG_TRACE(logGlobal);

	assert(finishingBattles.count(battleID) != 0);
	if(finishingBattles.count(battleID) == 0)
		return;

	auto & finishingBattle = finishingBattles[battleID];

	finishingBattle->remainingBattleQueriesCount--;
	logGlobal->trace("Decremented gameHandler->queries count to %d", finishingBattle->remainingBattleQueriesCount);

	if (finishingBattle->remainingBattleQueriesCount > 0)
		//Battle results will be handled when all battle gameHandler->queries are closed
		return;

	//TODO consider if we really want it to work like above. ATM each player as unblocked as soon as possible
	// but the battle consequences are applied after final player is unblocked. Hard to abuse...
	// Still, it looks like a hole.

	const auto battle = std::find_if(gameHandler->gameState().currentBattles.begin(), gameHandler->gameState().currentBattles.end(),
		[battleID](const auto & desiredBattle)
		{
			return desiredBattle->battleID == battleID;
		});
	assert(battle != gameHandler->gameState().currentBattles.end());

	const CGHeroInstance * winnerHero = nullptr;
	const CGHeroInstance * loserHero = nullptr;

	const auto campaignAttacker = (*battle)->battleGetArmyObject(BattleSide::ATTACKER)->id;
	const auto campaignDefender = (*battle)->battleGetArmyObject(BattleSide::DEFENDER)->id;
	const auto attackerHero = (*battle)->battleGetFightingHero(BattleSide::ATTACKER);
	const auto defenderHero = (*battle)->battleGetFightingHero(BattleSide::DEFENDER);
	era_compat::spell_training::closeBattleTraining(*gameHandler, attackerHero);
	era_compat::spell_training::closeBattleTraining(*gameHandler, defenderHero);
	era_compat::advanced_commander::finishBattle(*gameHandler, attackerHero, false);
	era_compat::advanced_commander::finishBattle(*gameHandler, defenderHero, false);
	const auto attackerSide = (*battle)->getSidePlayer(BattleSide::ATTACKER);
	const auto defenderSide = (*battle)->getSidePlayer(BattleSide::DEFENDER);
	bool winnerHasUnitsLeft = true;

	if (!finishingBattle->isDraw())
	{
		winnerHero = (*battle)->battleGetFightingHero(finishingBattle->winnerSide);
		loserHero = (*battle)->battleGetFightingHero(CBattleInfoEssentials::otherSide(finishingBattle->winnerSide));
		winnerHasUnitsLeft = winnerHero ? winnerHero->stacksCount() > 0 || (winnerHero->getCommander() && winnerHero->getCommander()->alive) : true;
	}

	std::optional<era_compat::bounty::Defeated> wanted;
	if(winnerHero && winnerHasUnitsLeft && loserHero)
		if(const auto gold = era_compat::bounty::reward(gameHandler->gameInfo(), *loserHero); gold > 0)
			wanted = era_compat::bounty::Defeated{loserHero->getHeroTypeID(), loserHero->getPortraitSource(), loserHero->id,
				winnerHero->getOwner(), loserHero->visitablePos(), static_cast<int>(loserHero->level), gold};

	BattleResultsApplied resultsApplied;

	std::vector<ArtifactInstanceID> dyingArtifacts;

	const auto addArtifactToDischarging = [&resultsApplied, &dyingArtifacts](const std::map<ArtifactPosition, ArtSlotInfo> & artMap,
			const ObjectInstanceID & id, const std::optional<SlotID> & creature = std::nullopt)
	{
		for(const auto & [slot, slotInfo] : artMap)
		{
			auto artInst = slotInfo.getArt();
			assert(artInst);
			const auto condition = artInst->getType()->getDischargeCondition();
			if (condition == DischargeArtifactCondition::BATTLE)
			{
				if (artInst->getCharges() <= 1 && artInst->getType()->getRemoveOnDepletion())
					dyingArtifacts.push_back(artInst->getId());

				auto & discharging = resultsApplied.dischargingArtifacts.emplace_back(artInst->getId(), 1);
				discharging.artLoc.emplace(id, creature, slot);
			}
		}
	};

	if(winnerHero && winnerHasUnitsLeft)
	{
		// Eagle Eye handling
		if(auto eagleEyeLevel = winnerHero->valOfBonuses(BonusType::LEARN_BATTLE_SPELL_LEVEL_LIMIT))
		{
			resultsApplied.learnedSpells.learn = 1;
			resultsApplied.learnedSpells.hid = finishingBattle->winnerId;
			for(const auto & spellId : (*battle)->getUsedSpells(CBattleInfoEssentials::otherSide(result.winner)))
			{
				const auto spell = spellId.toEntity(LIBRARY->spells());
				if(spell
					&& spell->getLevel() <= eagleEyeLevel
					&& !winnerHero->spellbookContainsSpell(spell->getId())
					&& gameHandler->getRandomGenerator().nextInt(99) < winnerHero->valOfBonuses(BonusType::LEARN_BATTLE_SPELL_CHANCE))
				{
					resultsApplied.learnedSpells.spells.insert(spell->getId());
				}
			}
		}

		// Growing artifacts handling
		const auto addArtifactToGrowing = [&resultsApplied](const std::map<ArtifactPosition, ArtSlotInfo> & artMap)
		{
			for(const auto & [slot, slotInfo] : artMap)
			{
				const auto artInst = slotInfo.getArt();
				assert(artInst);
				if(artInst->getType()->isGrowing())
					resultsApplied.growingArtifacts.emplace_back(artInst->getId());
			}
		};

		if(const auto commander = winnerHero->getCommander(); commander && commander->alive)
			addArtifactToGrowing(commander->artifactsWorn);
		addArtifactToGrowing(winnerHero->artifactsWorn);

		// Charged artifacts handling
		addArtifactToDischarging(winnerHero->artifactsWorn, winnerHero->id);
		if(const auto commander = winnerHero->getCommander())
			addArtifactToDischarging(commander->artifactsWorn, winnerHero->id, winnerHero->findStack(winnerHero->getCommander()));

		// Necromancy handling
		// Give raised units to winner, if any were raised, units will be given after casualties are taken
        if(!era_compat::sourceOblivionResult(*winnerHero,battleID))
            resultsApplied.raisedStack = winnerHero->calculateNecromancy(result);
        clearEraOblivionResult(*gameHandler,*winnerHero,battleID);
		const SlotID necroSlot = resultsApplied.raisedStack.getCreature() ? winnerHero->getSlotFor(resultsApplied.raisedStack.getCreature()) : SlotID();
		if(necroSlot != SlotID() && !finishingBattle->isDraw())
			gameHandler->addToSlot(StackLocation(finishingBattle->winnerId, necroSlot), resultsApplied.raisedStack.getCreature(), resultsApplied.raisedStack.getCount());
	}

    // Source BA53 runs after the original battle has already performed
    // Necromancy. Use a serialized one-shot receipt across result/level-up flow.
    if(winnerHero)giveEraHorn266Result(*gameHandler,*winnerHero,battleID,
        winnerHasUnitsLeft && !finishingBattle->isDraw());

	if(loserHero)
	{
		// Charged artifacts handling
		addArtifactToDischarging(loserHero->artifactsWorn, loserHero->id);
		if(const auto commander = loserHero->getCommander())
			addArtifactToDischarging(commander->artifactsWorn, loserHero->id, loserHero->findStack(loserHero->getCommander()));
	}

	// Moving artifacts handling
	if(result.result == EBattleResult::NORMAL && winnerHero && winnerHasUnitsLeft)
	{
		CArtifactFittingSet artFittingSet(*winnerHero);
		const auto addArtifactToTransfer =
			[&artFittingSet,
			 &dyingArtifacts](BulkMoveArtifacts & pack, const ArtifactPosition & srcSlot, const CArtifactInstance * art, bool equipmentOnly = false)
		{
			assert(art);
			if(vstd::contains(dyingArtifacts, art->getId()))
				return; // artifact will be removed soon and can't be transferred to winner hero

			const auto dstSlot = equipmentOnly ? ArtifactUtils::getArtEquippedPosition(&artFittingSet, art->getTypeId())
											   : ArtifactUtils::getArtAnyPosition(&artFittingSet, art->getTypeId());
			if(dstSlot != ArtifactPosition::PRE_FIRST)
			{
				pack.artsPack0.emplace_back(MoveArtifactInfo(srcSlot, dstSlot));
				if(ArtifactUtils::isSlotEquipment(dstSlot))
					pack.artsPack0.back().askAssemble = true;
				artFittingSet.putArtifact(dstSlot, art);
			}
		};

		if(loserHero)
		{
			BulkMoveArtifacts packHero(finishingBattle->victor, finishingBattle->loserId, finishingBattle->winnerId, false);
			packHero.srcArtHolder = finishingBattle->loserId;
			for(const auto & slot : ArtifactUtils::commonWornSlots())
			{
				if(const auto artSlot = loserHero->artifactsWorn.find(slot); artSlot != loserHero->artifactsWorn.end() && ArtifactUtils::isArtRemovable(*artSlot))
				{
					addArtifactToTransfer(packHero, artSlot->first, artSlot->second.getArt());
				}
			}
			if(era_bridge::classicWogOptionEnabled(gameHandler->gameInfo(), era_bridge::WogOption::CaptureWarMachines))
			{
				for(const auto machine : {ArtifactID::BALLISTA, ArtifactID::AMMO_CART, ArtifactID::FIRST_AID_TENT})
					if(const auto * artifact = era_compat::war_machine_upgrades::equipped(*loserHero, machine))
						addArtifactToTransfer(packHero, loserHero->getArtPos(artifact), artifact, true);
			}
			for(const auto & artSlot : loserHero->artifactsInBackpack)
			{
				if(const auto art = artSlot.getArt(); art->getTypeId() != ArtifactID::GRAIL)
					addArtifactToTransfer(packHero, loserHero->getArtPos(art), art);
			}
			if(!packHero.artsPack0.empty())
				resultsApplied.movingArtifacts.emplace_back(std::move(packHero));

			if(loserHero->getCommander())
			{
				BulkMoveArtifacts packCommander(finishingBattle->victor, finishingBattle->loserId, finishingBattle->winnerId, false);
				packCommander.srcCreature = loserHero->findStack(loserHero->getCommander());
				for(const auto & artSlot : loserHero->getCommander()->artifactsWorn)
					addArtifactToTransfer(packCommander, artSlot.first, artSlot.second.getArt());

				if(!packCommander.artsPack0.empty())
					resultsApplied.movingArtifacts.emplace_back(std::move(packCommander));
			}

			auto armyObj = dynamic_cast<const CArmedInstance*>(gameHandler->gameInfo().getObj(finishingBattle->loserId));
			for(const auto & armySlot : armyObj->stacks)
			{
				BulkMoveArtifacts packArmy(finishingBattle->victor, finishingBattle->loserId, finishingBattle->winnerId, false);
				packArmy.srcArtHolder = armyObj->id;
				packArmy.srcCreature = armySlot.first;
				for(const auto & artSlot : armySlot.second->artifactsWorn)
					addArtifactToTransfer(packArmy, artSlot.first, armySlot.second->getArt(artSlot.first));

				if(!packArmy.artsPack0.empty())
					resultsApplied.movingArtifacts.emplace_back(std::move(packArmy));
			}
		}
	}

	resultsApplied.battleID = battleID;
	resultsApplied.victor = finishingBattle->victor;
	resultsApplied.loser = finishingBattle->loser;
	//BattleResultsApplied does not end the battle, it only applies most of its consequences
	gameHandler->sendAndApply(resultsApplied);

    for(const auto * hero:{attackerHero,defenderHero})
        if(hero)appendEraConfluxTome(*gameHandler,*hero);

	// Remove beaten hero
	if(loserHero)
	{
		if(result.result == EBattleResult::NORMAL && era_compat::espionage::enabled(gameHandler->gameInfo())
		   && era_compat::espionage::spy(gameHandler->gameInfo(), *loserHero).assignment != era_compat::espionage::Assignment::None)
			era_compat::espionage::save(*gameHandler, *loserHero, {});
		RemoveObject ro(loserHero->id, finishingBattle->victor);
		gameHandler->sendAndApply(ro);
	}

	//retreat the victor if he/she has no pernament creatures left
	if (winnerHero && !winnerHasUnitsLeft)
	{
		RemoveObject ro(winnerHero->id, finishingBattle->loser);
		gameHandler->sendAndApply(ro);
		gameHandler->heroPool->onHeroEscaped(finishingBattle->victor, winnerHero);
	}

	// For draw case both heroes should be removed
	if(finishingBattle->isDraw())
	{

		if (attackerHero)
		{
			RemoveObject ro(attackerHero->id, defenderSide);
			gameHandler->sendAndApply(ro);
		}

		if (defenderHero)
		{
			RemoveObject ro(defenderHero->id, attackerSide);
			gameHandler->sendAndApply(ro);
		}

		if(gameHandler->gameInfo().getSettings().getBoolean(EGameSettings::HEROES_RETREAT_ON_WIN_WITHOUT_TROOPS))
		{
			if (attackerHero)
				gameHandler->heroPool->onHeroEscaped(attackerSide, attackerHero);
			if (defenderHero)
				gameHandler->heroPool->onHeroEscaped(defenderSide, defenderHero);
		}
	}

	if (result.result == EBattleResult::SURRENDER)
	{
		gameHandler->statistics->getPlayerAccumulator(finishingBattle->loser).numHeroSurrendered++;
		gameHandler->heroPool->onHeroSurrendered(finishingBattle->loser, loserHero);
	}

	if (result.result == EBattleResult::ESCAPE)
	{
		gameHandler->statistics->getPlayerAccumulator(finishingBattle->loser).numHeroEscaped++;
		gameHandler->heroPool->onHeroEscaped(finishingBattle->loser, loserHero);
	}

	//notify all players that battle has ended after all consequences are applied
	BattleEnded ended;
	ended.battleID = battleID;
	ended.victor = finishingBattle->victor;
	ended.loser = finishingBattle->loser;
	gameHandler->sourceCampaigns->demolitionBattleEnding(campaignAttacker,campaignDefender,!finishingBattle->isDraw()&&finishingBattle->winnerSide==BattleSide::ATTACKER&&winnerHasUnitsLeft);
	gameHandler->sendAndApply(ended);
	if(wanted)
		era_compat::bounty::afterBattle(*gameHandler, *wanted, winnerHero->level);
	gameHandler->sourceCampaigns->demolitionBattleEnded(campaignAttacker,campaignDefender,!finishingBattle->isDraw()&&finishingBattle->winnerSide==BattleSide::ATTACKER&&winnerHasUnitsLeft);
	if(winnerHero && winnerHasUnitsLeft && finishingBattle->winnerSide == BattleSide::ATTACKER && result.result == EBattleResult::NORMAL)
		era_compat::advanced_classes::offerDiplomacy(*gameHandler, *winnerHero);
	if(winnerHero && winnerHasUnitsLeft && result.result == EBattleResult::NORMAL)
	{
		era_compat::advanced_critical::rewardVictory(*gameHandler, *winnerHero);
		if(era_compat::advanced_classes::enabled(gameHandler->gameInfo()))
			era_compat::advanced_artifacts::classSetVictory(*gameHandler, *winnerHero, winnerHero->getCommander() != nullptr);
		era_compat::advanced_commander::choose(*gameHandler, *winnerHero);
	}

	//handle victory/loss of engaged players
	gameHandler->checkVictoryLossConditions({finishingBattle->loser, finishingBattle->victor});

	finishingBattles.erase(battleID);
	battleResults.erase(battleID);
}

void BattleResultProcessor::setBattleResult(const CBattleInfoCallback & battle, EBattleResult resultType, BattleSide victoriusSide)
{
	assert(battleResults.count(battle.getBattle()->getBattleID()) == 0);

	battleResults[battle.getBattle()->getBattleID()] = std::make_unique<BattleResult>();

	auto & battleResult = battleResults[battle.getBattle()->getBattleID()];
	battleResult->battleID = battle.getBattle()->getBattleID();
	battleResult->result = resultType;
	battleResult->winner = victoriusSide; //surrendering side loses
	battleResult->attacker = battle.getBattle()->getSidePlayer(BattleSide::ATTACKER);

	auto allStacks = battle.battleGetStacksIf([](const CStack * stack){

		if (stack->summoned)//don't take into account temporary summoned stacks
			return false;

		if (stack->isTurret())
			return false;

		return true;
	});

	for(const auto & st : allStacks) //setting casualties
	{
		si32 killed = st->getKilled();
		if(killed > 0)
			battleResult->casualties[st->unitSide()][st->creatureId()] += killed;
	}
}

bool BattleResultProcessor::battleIsEnding(const CBattleInfoCallback & battle) const
{
	return battleResults.count(battle.getBattle()->getBattleID()) != 0;
}
