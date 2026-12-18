#pragma once

#include "../CGameHandler.h"
#include "../../lib/CStack.h"
#include "../../lib/battle/BattleInfo.h"
#include "../../lib/era/EraSecondaryMagicSkills.h"
#include "../../lib/networkPacks/PacksForClientBattle.h"
#include "../../lib/spells/CSpellHandler.h"
#include "../../lib/spells/ISpellMechanics.h"

namespace era_compat::eagle_eye
{
inline const battle::Unit * targetUnit(const CBattleInfoCallback & battle, const spells::Target & targets)
{
	if(targets.empty())
		return nullptr;
	const auto & first = targets.front();
	return first.unitValue ? first.unitValue : battle.battleGetStackByPos(first.hexValue, false);
}

inline bool counter(CGameHandler & handler, const CBattleInfoCallback & battle, BattleSide side,
	const spells::Caster & caster, const CSpell & spell, const spells::Target & targets, bool heroCast)
{
	const auto * observer = battle.battleGetFightingHero(battle.otherSide(side));
	const int chance = era_bridge::enhanced_skills::counterSpellChance(observer);
	if(!chance)
		return false;

	const auto * target = targetUnit(battle, targets);
	if(heroCast ? !spell.isPositive() || spell.getIndex() > 69 : !target || target->unitSide() != side)
		return false;
	if(handler.getRandomGenerator().nextInt(0, 99) >= chance)
		return false;

	BattleSpellCast packet;
	packet.battleID = battle.getBattle()->getBattleID();
	packet.castByHero = heroCast;
	packet.side = side;
	packet.spellID = spell.getId();
	if(target)
	{
		packet.tile = target->getPosition();
		packet.resistedCres.insert(target->unitId());
	}
	else if(const auto * active = battle.battleActiveUnit())
	{
		packet.tile = active->getPosition();
		packet.resistedCres.insert(active->unitId());
	}
	if(!heroCast)
		packet.casterStack = caster.getCasterUnitId();

	const auto * hero = heroCast ? battle.battleGetFightingHero(side) : nullptr;
	const auto cost = hero ? battle.battleGetSpellCost(&spell, hero) : 1;
	handler.sendAndApply(packet);
	caster.spendMana(handler.spellcastEnvironment(), cost);

	BattleLogMessage message;
	message.battleID = packet.battleID;
	auto & line = message.lines.emplace_back();
	line.appendTextID("tum-era.skill.eagleEyeCountered");
	line.replaceRawString(observer->getNameTranslated());
	line.replaceRawString(spell.getNameTranslated());
	handler.sendAndApply(message);
	return true;
}
}
