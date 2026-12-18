#pragma once

#include "../CGameHandler.h"
#include "../../lib/CStack.h"
#include "../../lib/battle/BattleInfo.h"
#include "../../lib/era/EraEnhancedSecondarySkills.h"
#include "../../lib/gameState/CGameState.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../../lib/networkPacks/SetStackEffect.h"
#include "../../lib/spells/CSpellHandler.h"
#include "../../lib/spells/ISpellMechanics.h"

namespace era_compat::secondary_skills_battle
{
inline int withheldMana(CGameHandler & handler, const CBattleInfoCallback & battle, BattleSide side)
{
	const auto * hero = battle.battleGetFightingHero(side);
	const auto * opponent = battle.battleGetFightingHero(battle.otherSide(side));
	if(!hero || !opponent || !era_bridge::enhanced_skills::enabled(*hero->cb, era_bridge::WogOption::EnhancedMysticism))
		return 0;

	const int rank = opponent->getSecSkillLevel(SecondarySkill::MYSTICISM);
	const int initial = handler.gameState().getBattle(battle.getBattle()->getBattleID())->getSide(side).initialMana;
	return rank && initial > 0
		? initial - static_cast<int>(static_cast<int64_t>(initial) * (90 - 10 * rank) / 100) : 0;
}

inline void changeMysticismMana(CGameHandler & handler, const CBattleInfoCallback & battle, bool restore)
{
	for(const auto side : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		const auto amount = withheldMana(handler, battle, side);
		if(!amount)
			continue;

		SetMana change;
		change.hid = battle.battleGetFightingHero(side)->id;
		change.val = restore ? amount : -amount;
		change.mode = ChangeValueMode::RELATIVE;
		handler.sendAndApply(change);
	}
}

inline void blessLuckyStack(CGameHandler & handler, const CBattleInfoCallback & battle,
	const CGHeroInstance & hero, const CStack & stack)
{
	SetStackEffect change;
	change.battleID = battle.getBattle()->getBattleID();
	std::vector<Bonus> buffs;
	for(const auto skill : {PrimarySkill::ATTACK, PrimarySkill::DEFENSE})
		buffs.emplace_back(BonusDuration::ONE_BATTLE, BonusType::PRIMARY_SKILL, BonusSource::SECONDARY_SKILL,
			2, BonusSourceID(SecondarySkill(SecondarySkill::LUCK)), BonusSubtypeID(skill));
	change.toAdd.emplace_back(stack.unitId(), std::move(buffs));
	handler.sendAndApply(change);

	const auto * fortune = SpellID(SpellID::FORTUNE).toSpell();
	spells::BattleCast cast(&battle, &hero, spells::Mode::PASSIVE, fortune);
	cast.setSpellLevel(0);
	cast.setEffectPower(100);
	cast.setEffectDuration(100);
	spells::Target target;
	target.emplace_back(&stack);
	if(fortune->battleMechanics(&cast)->canBeCastAt(target))
		cast.cast(handler.spellcastEnvironment(), target);
}

inline void selectLuckyStacks(CGameHandler & handler, const CBattleInfoCallback & battle)
{
	if(!era_bridge::enhanced_skills::enabled(handler.gameInfo(), era_bridge::WogOption::EnhancedLuck))
		return;

	auto & random = handler.getRandomGenerator();
	for(const auto side : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		const auto * hero = battle.battleGetFightingHero(side);
		const int rank = hero ? hero->getSecSkillLevel(SecondarySkill::LUCK) : 0;
		if(!rank)
			continue;

		auto stacks = battle.battleGetStacksIf([&](const CStack * stack)
		{
			return stack->alive() && stack->unitSide() == side && stack->unitSlot().validSlot();
		});
		std::sort(stacks.begin(), stacks.end(), [](const CStack * left, const CStack * right)
		{
			return left->unitSlot() < right->unitSlot();
		});
		const int attempts = std::min(rank, static_cast<int>(stacks.size()));
		for(int attempt = 0; attempt < attempts; ++attempt)
		{
			const int index = random.nextInt(attempt, static_cast<int>(stacks.size()) - 1);
			std::swap(stacks[attempt], stacks[index]);
			if(random.nextInt(1, 100) <= 10 * rank)
				blessLuckyStack(handler, battle, *hero, *stacks[attempt]);
		}
	}
}
}
