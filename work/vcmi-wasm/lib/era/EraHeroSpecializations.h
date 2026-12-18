#pragma once

#include "EraEnhancedSecondarySkills.h"
#include "EraFirstAidMagic.h"
#include "../CCreatureHandler.h"
#include "../bonuses/Limiters.h"
#include "../entities/hero/CHero.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../spells/CSpellHandler.h"

namespace era_compat::hero_specializations
{
inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::HeroSpecializations);
}

inline SecondarySkill skill(const CGHeroInstance & hero)
{
	if(hero.getHeroType()->getJsonKey() == "core:adrienne")
		return SecondarySkill::FIRE_MAGIC;

	for(const auto & bonus : hero.getHeroType()->specialty)
	{
		switch(bonus->type)
		{
		case BonusType::PERCENTAGE_DAMAGE_BOOST:
			if(bonus->subtype == BonusSubtypeID(BonusCustomSubtype::damageTypeRanged))
				return SecondarySkill::ARCHERY;
			break;
		case BonusType::MOVEMENT:
			if(bonus->subtype == BonusSubtypeID(BonusCustomSubtype::heroMovementSea))
				return SecondarySkill::NAVIGATION;
			break;
		case BonusType::SPELL_DAMAGE: return SecondarySkill::SORCERY;
		case BonusType::LEARN_BATTLE_SPELL_CHANCE: return SecondarySkill::EAGLE_EYE;
		case BonusType::MANA_REGENERATION: return SecondarySkill::MYSTICISM;
		case BonusType::MAGIC_RESISTANCE: return SecondarySkill::RESISTANCE;
		case BonusType::MANA_PER_KNOWLEDGE_PERCENTAGE: return SecondarySkill::INTELLIGENCE;
		default: break;
		}
	}
	return first_aid_magic::specialist(hero) ? SecondarySkill::FIRST_AID : SecondarySkill::NONE;
}

inline CreatureID creatureFamily(const CGHeroInstance & hero)
{
	for(const auto & bonus : hero.getHeroType()->specialty)
	{
		if(bonus->type != BonusType::STACKS_SPEED || bonus->val != 1)
			continue;
		const auto family = std::dynamic_pointer_cast<const CCreatureTypeLimiter>(bonus->limiter);
		if(family && family->includeUpgrades)
			return family->creatureID;
	}
	return CreatureID::NONE;
}

inline SpellID openingSpell(SecondarySkill skill)
{
	switch(skill.toEnum())
	{
	case SecondarySkill::ARCHERY: return SpellID::PRECISION;
	case SecondarySkill::FIRST_AID: return SpellID::STONE_SKIN;
	case SecondarySkill::SORCERY: return SpellID::MISFORTUNE;
	case SecondarySkill::FIRE_MAGIC: return SpellID::CURSE;
	default: return SpellID::NONE;
	}
}

inline SpellID specialtySpell(const CGHeroInstance & hero)
{
	for(const auto & bonus : hero.getHeroType()->specialty)
	{
		if(bonus->type != BonusType::SPECIAL_SPELL_LEV && bonus->type != BonusType::SPECIAL_FIXED_VALUE_ENCHANT
			&& bonus->type != BonusType::SPECIAL_ADD_VALUE_ENCHANT && bonus->type != BonusType::SPECIFIC_SPELL_DAMAGE)
			continue;
		const auto id = bonus->subtype.as<SpellID>();
		if(id.hasValue() && id.toSpell()->isCombat())
			return id;
	}
	return SpellID::NONE;
}

struct AutomaticSpell
{
	SpellID id = SpellID::NONE;
	int frequency = 0;
};

inline AutomaticSpell automaticSpell(const CGHeroInstance & hero)
{
	const auto specialty = specialtySpell(hero);
	if(!specialty.hasValue())
		return {};

	SpellID result = specialty;
	const auto * original = specialty.toSpell();
	if(specialty == SpellID::FIRE_WALL)
		result = SpellID::SHIELD;
	else if(specialty == SpellID::FIREBALL || specialty == SpellID::INFERNO)
		result = SpellID::FIRE_SHIELD;
	else if(specialty == SpellID::PRECISION)
		result = SpellID::AIR_SHIELD;
	else if(specialty == SpellID::ANIMATE_DEAD || specialty == SpellID::RESURRECTION
		|| (original->getTargetType() == spells::AimType::LOCATION && original->getLevel() > 2 && !original->isDamage()))
		result = SpellID::SLOW;
	else if(specialty == SpellID::DEATH_RIPPLE || (original->getLevel() > 2 && original->isDamage()))
		result = SpellID::MAGIC_ARROW;

	const auto * spell = result.toSpell();
	const int level = spell->getLevel();
	int frequency = 5 * level + (spell->isDamage() ? 3 : level > 1 ? -level : 0);
	if(result == SpellID::MAGIC_ARROW)
		frequency = specialty == result ? 9 : 14;
	return {result, 2 * std::clamp(frequency, 7, 25)};
}

inline int temporaryMana(const CGHeroInstance & hero)
{
	return 3 * static_cast<int>(hero.level) + 9;
}

struct StackAbility
{
	BonusType type;
	int value;
	BonusSubtypeID subtype;
};

inline std::vector<StackAbility> stackAbilities(const CGHeroInstance & hero, SlotID slot, const CCreature & creature)
{
	const auto specialty = skill(hero);
	if(slot == SlotID::COMMANDER_SLOT_PLACEHOLDER)
	{
		if(specialty == SecondarySkill::INTELLIGENCE)
			return {{BonusType::DEATH_STARE, 1, BonusSubtypeID(BonusCustomSubtype::deathStareCommander)}};
		if(specialty == SecondarySkill::NAVIGATION)
			return {{BonusType::FLYING, 0, BonusSubtypeID(BonusCustomSubtype::movementFlying)}};
		if(creatureFamily(hero) == CreatureID::BALLISTA)
			return {{BonusType::SHOOTER, 0, {}}, {BonusType::NO_MELEE_PENALTY, 0, {}}};
	}
	if(slot.validSlot() && specialty == SecondarySkill::EAGLE_EYE && creature.getLevel() == 1)
		return {{BonusType::FLYING, 0, BonusSubtypeID(BonusCustomSubtype::movementFlying)}};
	return {};
}


inline std::string description(const CGHeroInstance & hero, std::string baseline)
{
	if(!enabled(*hero.cb))
		return baseline;
	const auto specialty = skill(hero);
	const auto opening = openingSpell(specialty);
	const auto automatic = automaticSpell(hero);
	MetaString detail;
	if(opening.hasValue())
	{
		detail.appendTextID("tum-era.specialization.opening");
		detail.replaceRawString(opening.toSpell()->getNameTranslated());
	}
	else if(specialty == SecondarySkill::MYSTICISM || specialty == SecondarySkill::RESISTANCE)
	{
		detail.appendTextID(specialty == SecondarySkill::MYSTICISM
			? "tum-era.specialization.mysticism" : "tum-era.specialization.resistance");
		detail.replaceNumber(temporaryMana(hero));
	}
	else if(specialty == SecondarySkill::EAGLE_EYE)
		detail.appendTextID("tum-era.specialization.eagleEye");
	else if(specialty == SecondarySkill::INTELLIGENCE)
		detail.appendTextID("tum-era.specialization.intelligence");
	else if(specialty == SecondarySkill::NAVIGATION)
		detail.appendTextID("tum-era.specialization.navigation");
	else if(creatureFamily(hero) == CreatureID::BALLISTA)
		detail.appendTextID("tum-era.specialization.ballista");
	else if(automatic.id.hasValue())
	{
		detail.appendTextID("tum-era.specialization.automatic");
		detail.replaceRawString(automatic.id.toSpell()->getNameTranslated());
	}
	else
		return baseline;
	return baseline + "\n\n" + detail.toString();
}

}
