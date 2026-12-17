#pragma once

#include "../../lib/CCreatureHandler.h"
#include "../../lib/CStack.h"
#include "../../lib/battle/BattleAttackInfo.h"
#include "../../lib/battle/CBattleInfoCallback.h"
#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/PacksForClientBattle.h"
#include "../CGameHandler.h"

namespace era_compat::war_machines
{
inline void fireOpeningBallista(CGameHandler & gameHandler, const CBattleInfoCallback & battle, const CStack & ballista, int rank)
{
	const CStack * target = nullptr;
	DamageRange shot;
	int64_t bestScore = 0;
	for(const auto * stack : battle.battleGetAllStacks(true))
	{
		if(stack->unitSide() == ballista.unitSide() || !stack->unitSlot().validSlot() || stack->getCount() <= 1)
			continue;

		const auto range = battle.calculateDmgRange(BattleAttackInfo(&ballista, stack, 0, true)).damage;
		const auto count = ballista.getCount();
		const auto minimum = range.min * rank / count;
		const auto maximum = range.max * rank / count;
		if(maximum < stack->getFirstHPleft())
			continue;

		const auto kills = std::min<int64_t>(stack->getCount() - 1, 1 + (maximum - stack->getFirstHPleft()) / stack->getMaxHealth());
		const auto score = kills * stack->unitType()->getFightValue();
		if(score > bestScore)
		{
			target = stack;
			shot = {minimum, maximum};
			bestScore = score;
		}
	}
	if(!target)
		return;

	auto & random = gameHandler.getRandomGenerator();
	BattleStackAttacked hit;
	hit.attackerID = ballista.unitId();
	hit.stackAttacked = target->unitId();
	hit.damageAmount = std::min<int64_t>(target->getAvailableHealth() - 1, battle.getBattle()->getActualDamage(shot, 1, random));
	target->prepareAttacked(hit, random);
	StacksInjured injuries;
	injuries.battleID = battle.getBattle()->getBattleID();
	injuries.stacks.push_back(hit);
	gameHandler.sendAndApply(injuries);
}

inline void fireOpeningArtillery(CGameHandler & gameHandler, const CBattleInfoCallback & battle)
{
	if(!map_rules::state(gameHandler.gameInfo())["rules"]["201"].Bool())
		return;
	for(const auto side : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		const auto * hero = battle.battleGetFightingHero(side);
		if(!hero || !hero->hasArt(ArtifactID::BALLISTA, true))
			continue;
		const auto rank = hero->getSecSkillLevel(SecondarySkill::ARTILLERY);
		if(rank == 0)
			continue;
		for(const auto * stack : battle.battleGetAllStacks(true))
			if(stack->unitSide() == side && stack->unitSlot() == SlotID::WAR_MACHINES_SLOT && stack->creatureId() == CreatureID::BALLISTA)
			{
				fireOpeningBallista(gameHandler, battle, *stack, rank);
				break;
			}
	}
}
}
