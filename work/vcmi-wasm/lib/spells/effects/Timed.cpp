/*
 * Timed.cpp, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#include "StdInc.h"
#include "../../era/EraXpTimed184Hooks.h"
#include "../../era/EraBankRush.h"
#include "../../era/EraMapRulesModel.h"
#include "../../era/EraPiercingShotBonuses.h"
#include "../../era/EraSpellTraining.h"

#include "Timed.h"
#include "../../era/EraWeakness45Generic.h"
#include "Registry.h"
#include "../ISpellMechanics.h"

#include "../../battle/IBattleState.h"
#include "../../battle/CBattleInfoCallback.h"
#include "../../battle/Unit.h"
#include "../../bonuses/BonusParameters.h"
#include "../../json/JsonBonus.h"
#include "../../mapObjects/CGHeroInstance.h"
#include "../../networkPacks/PacksForClientBattle.h"
#include "../../networkPacks/SetStackEffect.h"
#include "../../serializer/JsonSerializeFormat.h"

VCMI_LIB_NAMESPACE_BEGIN

namespace spells
{
namespace effects
{

static void describeEffect(std::vector<MetaString> & log, const Mechanics * m, const std::vector<Bonus> & bonuses, const battle::Unit * target) 
{
	auto addLogLine = [&](const int32_t baseTextID, const boost::logic::tribool & plural)
	{
		MetaString line;
		target->addText(line, EMetaText::GENERAL_TXT, baseTextID, plural);
		target->addNameReplacement(line, plural);
		log.push_back(std::move(line));
	};

	if(m->getSpellIndex() == SpellID::DISEASE)
	{
		addLogLine(553, boost::logic::indeterminate);
		return;
	}

	for(const auto & bonus : bonuses)
	{
		switch(bonus.type)
		{
		case BonusType::NOT_ACTIVE:
			{
				switch(bonus.subtype.as<SpellID>().toEnum())
				{
				case SpellID::STONE_GAZE:
					addLogLine(558, boost::logic::indeterminate);
					return;
				case SpellID::PARALYZE:
					addLogLine(563, boost::logic::indeterminate);
					return;
				default:
					break;
				}
			}
			break;
		case BonusType::POISON:
			addLogLine(561, boost::logic::indeterminate);
			return;
		case BonusType::BIND_EFFECT:
			addLogLine(-560, true);
			return;
		case BonusType::STACK_HEALTH:
			{
				if(bonus.val < 0)
				{
					BonusList unitHealth = *target->getBonuses(Selector::type()(BonusType::STACK_HEALTH));

					auto oldHealth = unitHealth.totalValue();
					unitHealth.push_back(std::make_shared<Bonus>(bonus));
					auto newHealth = unitHealth.totalValue();

					//"The %s shrivel with age, and lose %d hit points."
					MetaString line;
					target->addText(line, EMetaText::GENERAL_TXT, 551);
					target->addNameReplacement(line);

					line.replaceNumber(oldHealth - newHealth);
					log.push_back(std::move(line));
					return;
				}
			}
			break;
		default:
			break;
		}
	}
}

void Timed::apply(ServerCallback * server, const Mechanics * m, const EffectTarget & target) const
{
    if(era_compat::applyBankRush(*server,*m,target))return;
	const bool describe = server->describeChanges();
	int32_t duration = m->getEffectDuration();

	std::vector<Bonus> converted;
	convertBonus(m, duration, converted);

	std::shared_ptr<const Bonus> peculiarBonus = nullptr;
	std::shared_ptr<const Bonus> addedValueBonus = nullptr;
	std::shared_ptr<const Bonus> fixedValueBonus = nullptr; 

	const auto *casterHero = dynamic_cast<const CGHeroInstance *>(m->caster);
	if(casterHero)
	{ 
		peculiarBonus = casterHero->getFirstBonus(Selector::typeSubtype(BonusType::SPECIAL_PECULIAR_ENCHANT, BonusSubtypeID(m->getSpellId())));
		addedValueBonus = casterHero->getFirstBonus(Selector::typeSubtype(BonusType::SPECIAL_ADD_VALUE_ENCHANT, BonusSubtypeID(m->getSpellId())));
		fixedValueBonus = casterHero->getFirstBonus(Selector::typeSubtype(BonusType::SPECIAL_FIXED_VALUE_ENCHANT, BonusSubtypeID(m->getSpellId())));
	}	
	//TODO: does hero specialty should affects his stack casting spells?

	SetStackEffect sse;
	BattleLogMessage blm;
	blm.battleID = m->battle()->getBattle()->getBattleID();
	sse.battleID = m->battle()->getBattle()->getBattleID();

	for(const auto & t : target)
	{
		std::vector<Bonus> buffer;
		std::copy(converted.begin(), converted.end(), std::back_inserter(buffer));

		const battle::Unit * affected = t.unitValue;
		if(!affected)
		{
			logGlobal->error("[Internal error] Invalid target for timed effect");
			continue;
		}

		if(!affected->alive())
			continue;
        if(affected->hasBonusOfType(BonusType::ERA_SOURCE_STATUS_HEALTH) && m->getSpellId()==SpellID::POISON)
        {
            // Adapt only the canonical core71 contract. Other mods' custom
            // magnitudes retain native health calculations and before-turn ticks.
            const bool canonicalHealth=std::any_of(buffer.begin(),buffer.end(),[](const Bonus & b)
                {return b.type==BonusType::STACK_HEALTH && b.val==-10;});
            if(canonicalHealth)
                for(auto & item:buffer)
                    if(item.type==BonusType::POISON && item.val==30)item.val=50;
        }


		if(describe)
			describeEffect(blm.lines, m, converted, affected);


		//Apply hero specials - peculiar enchants
		const auto tier = std::max(affected->creatureLevel(), 1); //don't divide by 0 for certain creatures (commanders, war machines)
		if(peculiarBonus && peculiarBonus->parameters)
		{
			si32 power = 0;
			switch (peculiarBonus->parameters->toNumber())
			{
			case 0: //normal
				switch (tier)
				{
				case 1:
				case 2:
					power = 3;
					break;
				case 3:
				case 4:
					power = 2;
					break;
				case 5:
				case 6:
					power = 1;
					break;
				}
				break;
			case 1: 
				//Coronius style specialty bonus.
				//Please note that actual Coronius isnt here, because Slayer is a spell that doesnt affect monster stats and is used only in calculateDmgRange
				break;
			}
			if(m->isNegativeSpell())
			{
				//negative spells like weakness are defined in json with negative numbers, so we need do same here
				power = -1 * power;
			}
			for(Bonus& b : buffer)
			{
				b.val += power;
			}

		}

		if(addedValueBonus && addedValueBonus->parameters)
		{
			for(Bonus & b : buffer)
			{
				b.val += addedValueBonus->parameters->toNumber();
			}
		}
		if(fixedValueBonus && fixedValueBonus->parameters)
		{
			for(Bonus & b : buffer)
			{
				b.val = fixedValueBonus->parameters->toNumber();
			}
		}

        const bool nativeOriginalPeculiar=peculiarBonus && peculiarBonus->parameters
            && peculiarBonus->parameters->toNumber()==0 && casterHero
            && (casterHero->getHeroType()->getJsonKey()=="core:mirlanda"
                ||casterHero->getHeroType()->getJsonKey()=="core:olema");
        if(era_compat::applySourceWeakness45Generic(server,m,affected,buffer,duration,
            nativeOriginalPeculiar,fixedValueBonus && fixedValueBonus->parameters) && buffer.empty())continue;
        if(era_compat::applyNativeXpTimed184(server,m,*affected,buffer,duration))continue;

		if(cumulative)
			sse.toAdd.emplace_back(affected->unitId(), buffer);
		else
			sse.toUpdate.emplace_back(affected->unitId(), buffer);
	}

	if(!(sse.toAdd.empty() && sse.toUpdate.empty()))
		server->apply(sse);

	if(describe && !blm.lines.empty())
		server->apply(blm);
}

void Timed::convertBonus(const Mechanics * m, int32_t & duration, std::vector<Bonus> & converted) const
{
	int32_t maxDuration = 0;
	const auto * hero = m->isHeroCast() ? m->caster->getHeroCaster() : nullptr;
	const int training = hero && era_compat::spell_training::enabled(*hero->cb)
		&& era_compat::spell_training::supported(*m->getSpell())
		? era_compat::spell_training::trainingBonus(*hero, m->getSpellIndex()) : 0;

	for(const auto & b : bonus)
	{
		Bonus nb(*b);

		//use configured duration if present
		if(nb.turnsRemain == 0)
			nb.turnsRemain = duration;
		vstd::amax(maxDuration, nb.turnsRemain);

		nb.sid = BonusSourceID(m->getSpellId()); //for all
		nb.source = BonusSource::SPELL_EFFECT;//for all

		//fix to original config: shield should display damage reduction
		if((nb.sid.as<SpellID>() == SpellID::SHIELD || nb.sid.as<SpellID>() == SpellID::AIR_SHIELD) && (nb.type == BonusType::GENERAL_DAMAGE_REDUCTION))
			nb.val = 100 - nb.val;
		//we need to know who cast Bind
		else if(nb.sid.as<SpellID>() == SpellID::BIND && nb.type == BonusType::BIND_EFFECT && m->caster->getHeroCaster() == nullptr)
			nb.parameters = std::make_shared<BonusParameters>(m->caster->getCasterUnitId());

		if(training)
		{
			const bool subtract = nb.val < 0 || nb.type == BonusType::ALWAYS_MINIMUM_DAMAGE;
			nb.val += subtract ? -training : training;
			if(nb.type == BonusType::GENERAL_DAMAGE_REDUCTION || nb.type == BonusType::SPELL_DAMAGE_REDUCTION)
				nb.val = std::min(nb.val, 100);
		}
		converted.push_back(nb);
	}

	const auto spell = m->getSpellIndex();
	if(!converted.empty() && (spell == SpellID::BLESS || spell == SpellID::CURSE || spell == SpellID::AIR_SHIELD))
	{
		const auto * army = m->battle()->getBattle()->getSideArmy(BattleSide::ATTACKER);
		if(army && army->cb && era_compat::map_rules::state(*army->cb)["piercingShotApplied"].Bool())
		{
			const auto & effect = converted.front();
			Bonus mastery(effect.duration, BonusType::NONE, BonusSource::SPELL_EFFECT, m->getEffectLevel(), effect.sid);
			mastery.turnsRemain = effect.turnsRemain;
			mastery.stacking = era_compat::piercing_shot::spellMasteryMarker;
			mastery.hidden = true;
			converted.push_back(std::move(mastery));
		}
	}

	//if all spell effects have special duration, use it later for special bonuses
	duration = maxDuration;
}

void Timed::serializeJsonUnitEffect(JsonSerializeFormat & handler)
{
	assert(!handler.saving);
	handler.serializeBool("cumulative", cumulative, false);
	{
		auto guard = handler.enterStruct("bonus");
		const JsonNode & data = handler.getCurrent();

		for(const auto & p : data.Struct())
		{
			//TODO: support JsonSerializeFormat in Bonus
			auto guard = handler.enterStruct(p.first);
			const JsonNode & bonusNode = handler.getCurrent();
			auto b = JsonUtils::parseBonus(bonusNode);
			if (b)
				bonus.push_back(b);
			else
				logMod->error("Failed to parse bonus '%s'!", p.first);
		}
	}
}

}
}

VCMI_LIB_NAMESPACE_END
