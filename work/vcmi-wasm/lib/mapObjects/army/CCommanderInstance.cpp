/*
 * CCommanderInstance.cpp, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#include "StdInc.h"
#include "CCommanderInstance.h"
#include "../../era/EraEnhancedCommanderSpells.h"
#include "../../era/EraSourceCreatureLevels.h"
#include "../../era/EraStartingLevelRules.h"
#include "../../era/EraWogOptions.h"

#include "../../CCreatureHandler.h"
#include "../../GameLibrary.h"
#include "../../StartInfo.h"
#include "../../callback/IGameInfoCallback.h"
#include "../../entities/hero/CHeroHandler.h"

VCMI_LIB_NAMESPACE_BEGIN

namespace
{
const BonusSourceID innateCommanderSource{BonusCustomSource(0x574f4735)};
}

CCommanderInstance::CCommanderInstance(IGameInfoCallback * cb)
	: CStackInstance(cb)
{
}

CCommanderInstance::CCommanderInstance(IGameInfoCallback * cb, const CreatureID & id)
	: CStackInstance(cb, BonusNodeType::COMMANDER, false)
	, name("Commando")
{
	alive = true;
	level = 1;
	setCount(1);
	setType(nullptr);
	secondarySkills.resize(ECommander::SPELL_POWER + 1);
	setType(id);
	initializeEnhancedCommander();
	//TODO - parse them
}

void CCommanderInstance::setAlive(bool Alive)
{
	//TODO: helm of immortality
	alive = Alive;
	if(!alive)
	{
		removeBonusesRecursive(Bonus::UntilCommanderKilled);
	}
}

bool CCommanderInstance::canGainExperience() const
{
	return alive;
}

int CCommanderInstance::getExpRank() const
{
    if(eraExperienceWord)return level;
	return LIBRARY->heroh->level(getTotalExperience());
}

int CCommanderInstance::getLevel() const
{
	return std::max(1, getExpRank());
}

void CCommanderInstance::levelUp()
{
	level++;
	if(enhancedType())
	{
		refreshEnhancedStats();
		return;
	}
	for(const auto & bonus : LIBRARY->creh->commanderLevelPremy)
	{ //grant all regular level-up bonuses
		accumulateBonus(bonus);
	}
}

std::optional<era_bridge::enhanced_commander::Type> CCommanderInstance::enhancedType() const
{
	using era_bridge::enhanced_commander::Type;
	const auto * start = cb ? cb->getStartInfo() : nullptr;
	if(!getType() || !start || start->mode == EStartMode::CAMPAIGN
		|| !era_bridge::wogOptionEnabled(*cb, era_bridge::WogOption::EnhancedCommanders, false))
		return {};
	const auto original = era_bridge::sourceCreatureIdForLevel(getType()->getJsonKey());
	if(!original || *original < 174 || *original > 182)
		return {};
	return static_cast<Type>(*original - 174);
}

std::optional<MetaString> CCommanderInstance::enhancedSkillDescription(int skill, int rank) const
{
	const auto type = enhancedType();
	if(!type)
		return {};
	auto ranks = secondarySkills;
	ranks.at(skill) = rank;
	const auto stats = era_bridge::enhanced_commander::stats(*type, level, {
		ranks.at(ECommander::ATTACK), ranks.at(ECommander::DEFENSE), ranks.at(ECommander::HEALTH),
		ranks.at(ECommander::DAMAGE), ranks.at(ECommander::SPEED), ranks.at(ECommander::SPELL_POWER)});
	constexpr std::array keys{"attack", "defense", "health", "damage", "speed", "magic"};
	const std::array totals{stats.attack, stats.defense, stats.health, stats.minDamage, stats.speed, stats.magic};
	MetaString description;
	description.appendTextID(std::string("tum-era.commander.skill.") + keys.at(skill));
	description.replaceNumber(totals.at(skill));
	if(skill == ECommander::DAMAGE)
		description.replaceNumber(stats.maxDamage);
	if(skill == ECommander::SPELL_POWER)
	{
		description.replaceNumber(stats.resistance);
		description.replaceNumber(1 + rank);
	}
	return description;
}

void CCommanderInstance::refreshEnhancedStats()
{
	const auto type = enhancedType();
	if(!type)
		return;
	const auto * creature = getCreature();
	const auto ranked = era_bridge::enhanced_commander::stats(*type, level, {
		secondarySkills.at(ECommander::ATTACK), secondarySkills.at(ECommander::DEFENSE),
		secondarySkills.at(ECommander::HEALTH), secondarySkills.at(ECommander::DAMAGE),
		secondarySkills.at(ECommander::SPEED), secondarySkills.at(ECommander::SPELL_POWER)});
	const BonusSourceID source{BonusCustomSource(0x574f4733)};
	removeBonuses(Selector::source(BonusSource::COMMANDER, source));
	const auto add = [&](BonusType bonusType, int amount, BonusSubtypeID subtype = BonusSubtypeID())
	{
		if(amount)
			addNewBonus(std::make_shared<Bonus>(BonusDuration::PERMANENT, bonusType, BonusSource::COMMANDER,
				amount, source, subtype, BonusValueType::BASE_NUMBER));
	};
	const auto spellModifier = [&](BonusType bonusType)
	{
		return creature->getExportedBonusList().valOfBonuses(Selector::type()(bonusType));
	};
	add(BonusType::PRIMARY_SKILL, ranked.attack - creature->getBaseAttack(), BonusSubtypeID(PrimarySkill::ATTACK));
	add(BonusType::PRIMARY_SKILL, ranked.defense - creature->getBaseDefense(), BonusSubtypeID(PrimarySkill::DEFENSE));
	add(BonusType::STACK_HEALTH, ranked.health - creature->getBaseHitPoints());
	add(BonusType::CREATURE_DAMAGE, ranked.minDamage - creature->getBaseDamageMin(), BonusCustomSubtype::creatureDamageMin);
	add(BonusType::CREATURE_DAMAGE, ranked.maxDamage - creature->getBaseDamageMax(), BonusCustomSubtype::creatureDamageMax);
	add(BonusType::STACKS_SPEED, ranked.speed - creature->getBaseSpeed());
	add(BonusType::CREATURE_SPELL_POWER, ranked.magic * 100 - spellModifier(BonusType::CREATURE_SPELL_POWER));
	add(BonusType::CREATURE_ENCHANT_POWER, ranked.magic - spellModifier(BonusType::CREATURE_ENCHANT_POWER));
	add(BonusType::SPELL_DAMAGE_REDUCTION, -spellModifier(BonusType::SPELL_DAMAGE_REDUCTION), BonusSubtypeID(SpellSchool::ANY));
	add(BonusType::MAGIC_RESISTANCE, ranked.resistance);
}

std::vector<std::shared_ptr<Bonus>> CCommanderInstance::abilityBonuses(int ability) const
{
	if(enhancedType() && (ability == 107 || ability == 108 || ability == 113))
	{
		auto bonus = std::make_shared<Bonus>();
		bonus->source = BonusSource::COMMANDER;
		if(ability == 107)
		{
			bonus->type = BonusType::NONE;
			bonus->hidden = true;
			bonus->description.appendTextID("tum-era.commander.ability.block");
		}
		else if(ability == 108)
		{
			bonus->type = BonusType::MAGIC_MIRROR;
			bonus->val = 40;
			bonus->valType = BonusValueType::INDEPENDENT_MAX;
		}
		else
		{
			bonus->type = BonusType::SPELL_AFTER_ATTACK;
			bonus->subtype = BonusSubtypeID(SpellID(SpellID::POISON));
			bonus->val = 50;
			bonus->convertAddInfo({0, 0});
		}
		return {bonus};
	}
	return LIBRARY->creh->skillRequirements.at(ability - 100).first;
}

void CCommanderInstance::initializeEnhancedCommander()
{
	const auto type = enhancedType();
	if(!type)
		return;
	const auto ability = era_bridge::enhanced_commander::startingAbilities.at(static_cast<std::size_t>(*type));
	if(specialSkills.insert(ability).second)
		for(const auto & bonus : abilityBonuses(ability))
		{
			auto innate = std::make_shared<Bonus>(*bonus);
			innate->source = BonusSource::COMMANDER;
			innate->sid = innateCommanderSource;
			addNewBonus(innate);
		}
	const auto spellbook = era_bridge::enhanced_commander::spells(*type);
	if(*type == era_bridge::enhanced_commander::Type::AstralSpirit)
		addNewBonus(std::make_shared<Bonus>(BonusDuration::PERMANENT, BonusType::NON_LIVING,
			BonusSource::COMMANDER, 0, era_bridge::enhanced_commander::replacementSource()));
	if(spellbook.replaced != SpellID::NONE)
	{
		const auto source = era_bridge::enhanced_commander::replacementSource();
		addNewBonus(std::make_shared<Bonus>(BonusDuration::PERMANENT, BonusType::SPELLCASTER,
			BonusSource::COMMANDER, 1, source, BonusSubtypeID(spellbook.primary)));
		auto marker = std::make_shared<Bonus>(BonusDuration::PERMANENT, BonusType::NONE,
			BonusSource::COMMANDER, 1, source, BonusSubtypeID(spellbook.replaced));
		marker->hidden = true;
		addNewBonus(marker);
	}
	refreshEnhancedStats();
}

void CCommanderInstance::recruitAs(CreatureID creature)
{
	if(getId() != creature)
	{
		if(const auto previous = enhancedType())
		{
			const auto ability = era_bridge::enhanced_commander::startingAbilities.at(static_cast<std::size_t>(*previous));
			const auto innate = Selector::source(BonusSource::COMMANDER, innateCommanderSource);
			if(getExportedBonusList().getFirst(innate))
			{
				removeBonuses(innate);
				specialSkills.erase(ability);
			}
			removeBonuses(Selector::source(BonusSource::COMMANDER, era_bridge::enhanced_commander::replacementSource()));
		}
		setType(creature.toCreature(), true);
		initializeEnhancedCommander();
	}
	setAlive(true);
}

ArtBearer CCommanderInstance::bearerType() const
{
	return ArtBearer::COMMANDER;
}

bool CCommanderInstance::gainsLevel() const
{
    if(eraExperienceWord)
        return alive&&level<75&&level<LIBRARY->heroh->maxSupportedLevel()
            &&int64_t(era_bridge::starting_level::signedWord(uint32_t(getTotalExperience())))>=int64_t(LIBRARY->heroh->reqExp(level+1));
	return level < LIBRARY->heroh->maxSupportedLevel() && getTotalExperience() >= LIBRARY->heroh->reqExp(level + 1);
}

VCMI_LIB_NAMESPACE_END
