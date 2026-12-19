#pragma once

#include "../../lib/CStack.h"
#include "../../lib/battle/CBattleInfoCallback.h"
#include "../../lib/battle/CUnitState.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/era/EraPiercingShotBonuses.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../../lib/networkPacks/PacksForClientBattle.h"
#include "../CGameHandler.h"
#include "../IGameServer.h"
#include <vstd/RNG.h>

namespace era_compat::piercing_shot
{
inline void initialize(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::PiercingShot))
		return;
	auto saved = map_rules::state(world);
	if(saved["piercingShotApplied"].Bool())
		return;
	const auto * start = world.getStartInfo();
	std::vector<PlayerColor> humanPlayers;
	for(const auto & player : start->playerInfos)
		if(player.second.isControlledByHuman())
			humanPlayers.push_back(player.first);
	if(humanPlayers.empty()
	   || !std::all_of(
		   humanPlayers.begin() + 1,
		   humanPlayers.end(),
		   [&](PlayerColor player)
		   {
			   return handler.gameServer().hasBothPlayersAtSameConnection(humanPlayers.front(), player);
		   }
	   ))
		return;
	saved["piercingShotApplied"].Bool() = true;
	EraGameplayChange packet;
	packet.system = "mapRules";
	packet.state = std::move(saved);
	handler.sendAndApply(packet);
}

inline int mastery(const CStack & unit, SpellID spell)
{
	const auto bonuses = unit.getBonuses(Selector::source(BonusSource::SPELL_EFFECT, BonusSourceID(spell)));
	if(bonuses->empty())
		return 0;
	const auto tagged = std::find_if(
		bonuses->begin(),
		bonuses->end(),
		[](const auto & bonus)
		{
			return bonus->type == BonusType::NONE && bonus->stacking == spellMasteryMarker;
		}
	);
	if(tagged != bonuses->end())
		return (*tagged)->val >= MasteryLevel::ADVANCED ? 2 : 1;
	const bool advanced = std::any_of(
		bonuses->begin(),
		bonuses->end(),
		[spell](const auto & bonus)
		{
			if(spell == SpellID::AIR_SHIELD)
				return bonus->type == BonusType::GENERAL_DAMAGE_REDUCTION && bonus->val >= 50;
			const auto type = spell == SpellID::BLESS ? BonusType::ALWAYS_MAXIMUM_DAMAGE : BonusType::ALWAYS_MINIMUM_DAMAGE;
			return bonus->type == type && bonus->val > 0;
		}
	);
	return advanced ? 2 : 1;
}

inline int archeryBonus(const CGHeroInstance * hero)
{
	if(!hero)
		return 0;
	constexpr std::array percent{0, 10, 25, 50};
	const auto rank = hero->getSecSkillLevel(SecondarySkill::ARCHERY);
	int bonus = percent[std::min<std::size_t>(rank, percent.size() - 1)];
	for(int index = 0; index < 3; ++index)
		if(hero->hasArt(ArtifactID(60 + index), true, false))
			bonus += (index + 1) * 5;
	return bonus;
}

inline void append(CGameHandler & handler, const CBattleInfoCallback & battle, BattleAttack & attack, const CStack & attacker, const CStack & primary)
{
	if(!attack.shot() || !marksman(attacker.creatureId()) || !active(attacker) || mastery(primary, SpellID::AIR_SHIELD))
		return;
	const auto position = attack.tile;
	const BattleHex destination(era_bridge::piercing_shot::behind(attacker.getPosition().toInt(), position.toInt()));
	if(!destination.isAvailable() || BattleHex::getDistance(position, destination) != 1)
		return;
	const auto * victim = battle.battleGetStackByPos(destination);
	if(!victim || victim == &primary || victim->unitSide() == attacker.unitSide()
	   || std::any_of(
		   attack.bsa.begin(),
		   attack.bsa.end(),
		   [victim](const auto & item)
		   {
			   return item.stackAttacked == victim->unitId();
		   }
	   ))
		return;

	BattleStackAttacked hit;
	hit.attackerID = attacker.unitId();
	hit.stackAttacked = victim->unitId();
	hit.flags = BattleStackAttacked::SECONDARY;
	hit.damageAmount = era_bridge::piercing_shot::secondaryDamage(
		attacker.getCount(),
		attacker.getAttack(true),
		victim->getDefense(true),
		archeryBonus(battle.battleGetFightingHero(attacker.unitSide())),
		{.bless = mastery(attacker, SpellID::BLESS), .curse = mastery(attacker, SpellID::CURSE), .airShield = mastery(*victim, SpellID::AIR_SHIELD)}
	);
	victim->prepareAttacked(hit, handler.getRandomGenerator());
	attack.bsa.push_back(std::move(hit));
}
}
