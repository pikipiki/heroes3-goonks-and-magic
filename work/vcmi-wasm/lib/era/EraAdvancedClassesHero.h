#pragma once

#include "../CCreatureHandler.h"
#include "../bonuses/Limiters.h"
#include "../entities/hero/CHeroHandler.h"
#include "../gameState/CGameState.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapObjects/army/CCommanderInstance.h"
#include "../mapping/CMap.h"
#include "../texts/CGeneralTextHandler.h"
#include "EraAdvancedClassesProgression.h"
#include "EraAdvancedCommanderClassRules.h"
#include "EraEnhancedSecondarySkills.h"
#include "EraSpellTrainingRules.h"
#include <charconv>

namespace era_compat::advanced_classes
{
inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::AdvancedClasses);
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["advancedClasses"];
}

inline std::string heroKey(const CGHeroInstance & hero)
{
	return std::to_string(hero.getHeroTypeID().getNum());
}

inline std::string skillKey(SecondarySkill skill)
{
	return std::to_string(skill.getNum());
}

inline int skillRank(const CGHeroInstance & hero, SecondarySkill skill)
{
	const int nativeRank = hero.getSecSkillLevel(skill);
	if(nativeRank != expert || !enabled(*hero.cb))
		return nativeRank;
	const auto & saved = state(*hero.cb)[heroKey(hero)]["skills"][skillKey(skill)];
	return std::clamp<int>(saved.Integer(), expert, grandmaster);
}

inline Points classPoints(const CGHeroInstance & hero)
{
	Skills skills{};
	for(std::size_t index = 0; index < skills.size(); ++index)
		skills[index] = skillRank(hero, SecondarySkill(index));
	const auto fromSkills = skillPoints(skills);
	const auto fromType = heroOffset(hero.getHeroTypeID().getNum());
	const int fromBadge = hero.hasArt(ArtifactID(49), true, false) ? 1 : 0;
	Points result{};
	for(std::size_t index = 0; index < result.size(); ++index)
		result[index] = fromSkills[index] + fromType[index] + fromBadge;
	return result;
}

inline int chosenClass(const CGHeroInstance & hero)
{
	return state(*hero.cb)[heroKey(hero)]["class"].Integer();
}

inline bool supportsMastery(SecondarySkill skill)
{
	return numericValue(skill.getNum(), master) > 0;
}

inline bool canPromote(const CGHeroInstance & hero, SecondarySkill skill)
{
	if(!enabled(*hero.cb) || !supportsMastery(skill))
		return false;
	const int rank = skillRank(hero, skill);
	if(rank < expert || rank >= grandmaster)
		return false;
	const auto points = classPoints(hero);
	return canPromote(points, chooseClass(points, chosenClass(hero)), skill.getNum(), rank);
}

inline bool modifiesBonus(SecondarySkill skill, BonusType type)
{
	switch(skill.toEnum())
	{
		case SecondarySkill::PATHFINDING:
			return type == BonusType::ROUGH_TERRAIN_DISCOUNT;
		case SecondarySkill::SCOUTING:
			return type == BonusType::SIGHT_RADIUS;
		case SecondarySkill::LEADERSHIP:
			return type == BonusType::MORALE;
		case SecondarySkill::MYSTICISM:
			return type == BonusType::MANA_REGENERATION;
		case SecondarySkill::LUCK:
			return type == BonusType::LUCK;
		case SecondarySkill::EAGLE_EYE:
			return type == BonusType::LEARN_BATTLE_SPELL_CHANCE;
		case SecondarySkill::SCHOLAR:
			return type == BonusType::LEARN_MEETING_SPELL_LIMIT;
		case SecondarySkill::ARCHERY:
		case SecondarySkill::OFFENCE:
			return type == BonusType::PERCENTAGE_DAMAGE_BOOST;
		case SecondarySkill::LOGISTICS:
			return type == BonusType::MOVEMENT;
		case SecondarySkill::NECROMANCY:
			return type == BonusType::UNDEAD_RAISE_PERCENTAGE;
		case SecondarySkill::ESTATES:
			return type == BonusType::GENERATE_RESOURCE;
		case SecondarySkill::LEARNING:
			return type == BonusType::HERO_EXPERIENCE_GAIN_PERCENT;
		case SecondarySkill::ARMORER:
			return type == BonusType::GENERAL_DAMAGE_REDUCTION;
		case SecondarySkill::INTELLIGENCE:
			return type == BonusType::MANA_PER_KNOWLEDGE_PERCENTAGE;
		case SecondarySkill::SORCERY:
			return type == BonusType::SPELL_DAMAGE;
		case SecondarySkill::RESISTANCE:
			return type == BonusType::MAGIC_RESISTANCE;
		default:
			return false;
	}
}

inline void applySkill(const CGHeroInstance & hero, SecondarySkill skill, Bonus & bonus)
{
	if(!enabled(*hero.cb) || !modifiesBonus(skill, bonus.type))
		return;
	const auto rank = skillRank(hero, skill);
	if(const int value = numericValue(skill.getNum(), rank))
		bonus.val = value;
}

inline int mysticismPercentageMana(const CGHeroInstance & hero)
{
	if(!enabled(*hero.cb))
		return 0;
	const int rank = skillRank(hero, SecondarySkill::MYSTICISM);
	constexpr std::array percentages{0, 5, 6, 7, 8, 10};
	return static_cast<int>(static_cast<int64_t>(hero.manaLimit()) * percentages[rank] / 100);
}

inline SpellSchool elementalSchool(SecondarySkill skill)
{
	switch(skill.toEnum())
	{
		case SecondarySkill::AIR_MAGIC:
			return SpellSchool::AIR;
		case SecondarySkill::FIRE_MAGIC:
			return SpellSchool::FIRE;
		case SecondarySkill::WATER_MAGIC:
			return SpellSchool::WATER;
		case SecondarySkill::EARTH_MAGIC:
			return SpellSchool::EARTH;
		default:
			return SpellSchool::ANY;
	}
}

inline void applyMasterAbility(CGHeroInstance & hero, SecondarySkill skill)
{
	if(!enabled(*hero.cb))
		return;
	const int rank = skillRank(hero, skill);
	if(rank < master)
		return;
	const auto add = [&](BonusType type, int value, BonusSubtypeID subtype = BonusSubtypeID())
	{
		hero.addNewBonus(std::make_shared<Bonus>(BonusDuration::PERMANENT, type, BonusSource::SECONDARY_SKILL, value, BonusSourceID(skill), subtype));
	};
	if(skill == SecondarySkill::ARCHERY)
	{
		add(BonusType::NO_WALL_PENALTY, 0);
		if(rank == grandmaster)
			add(BonusType::NO_DISTANCE_PENALTY, 0);
	}
	if(skill == SecondarySkill::TACTICS)
	{
		const int stats = numericValue(skill.getNum(), rank);
		add(BonusType::PRIMARY_SKILL, stats, BonusSubtypeID(PrimarySkill::ATTACK));
		add(BonusType::PRIMARY_SKILL, stats, BonusSubtypeID(PrimarySkill::DEFENSE));
		add(BonusType::STACKS_SPEED, 2);
		add(BonusType::CREATURE_DAMAGE, 1, BonusSubtypeID(BonusCustomSubtype::creatureDamageBoth));
	}
	const auto school = elementalSchool(skill);
	if(school != SpellSchool::ANY)
		add(BonusType::SPELL_DAMAGE, numericValue(skill.getNum(), rank), BonusSubtypeID(SpellSchool(school)));
}

inline void applyHealthBonuses(CGHeroInstance & hero, SecondarySkill skill)
{
	if(!enabled(*hero.cb))
		return;
	const int rank = skillRank(hero, skill);
	if(!rank || (skill != SecondarySkill::FIRST_AID && skill != SecondarySkill::BALLISTICS && skill != SecondarySkill::ARTILLERY))
		return;
	auto bonus = std::make_shared<Bonus>(
		BonusDuration::PERMANENT, BonusType::STACK_HEALTH, BonusSource::SECONDARY_SKILL, numericValue(skill.getNum(), rank), BonusSourceID(skill)
	);
	if(skill == SecondarySkill::ARTILLERY)
		bonus->addLimiter(std::make_shared<CCreatureTypeLimiter>(*CreatureID(CreatureID::BALLISTA).toCreature(), false));
	else
	{
		bonus->valType = BonusValueType::PERCENT_TO_BASE;
		if(skill == SecondarySkill::BALLISTICS)
			bonus->addLimiter(std::make_shared<HasAnotherBonusLimiter>(BonusType::SIEGE_WEAPON));
	}
	hero.addNewBonus(bonus);
}

inline std::string rankName(int rank)
{
	if(rank <= expert)
		return LIBRARY->generaltexth->levels[std::clamp(rank, 1, expert) - 1];
	return LIBRARY->generaltexth->translate("tum-era.advancedClasses.rank." + std::to_string(rank));
}

inline std::string classDisplayName(const CGHeroInstance & hero)
{
	if(!enabled(*hero.cb))
		return hero.getClassNameTranslated();
	const auto points = classPoints(hero);
	const int chosen = chosenClass(hero) & eligibleClassMask(points);
	return chosen ? rankName(classRank(points, chosen)) + " " + LIBRARY->generaltexth->translate("tum-era.advancedClasses.class." + std::to_string(chosen))
				  : hero.getClassNameTranslated();
}

inline std::string masteryDescription(SecondarySkill skill, int rank)
{
	MetaString description;
	description.appendTextID("tum-era.advancedClasses.skill." + skillKey(skill));
	description.replaceNumber(numericValue(skill.getNum(), rank));
	if(skill == SecondarySkill::NAVIGATION)
		description.replaceNumber(nobilityChestBonus(rank));
	if(skill == SecondarySkill::WISDOM)
	{
		description.replaceNumber(wisdomCriticalDamage(rank));
		description.replaceNumber(wisdomPower(rank));
	}
	return description.toString();
}

inline int readNumericKey(std::string_view key)
{
	int result = -1;
	const auto [end, error] = std::from_chars(key.data(), key.data() + key.size(), result);
	return error == std::errc{} && end == key.data() + key.size() ? result : -1;
}

inline bool validProgressCounter(const JsonNode & value, int maximum)
{
	return value.isNull() || (value.isNumber() && value.Integer() >= 0 && value.Integer() <= maximum && value.Float() == value.Integer());
}

inline void validateSpellTraining(const JsonNode & spells)
{
	if(spells.isNull())
		return;
	if(!spells.isStruct() || spells.Struct().size() > 69)
		throw std::runtime_error("Invalid spell training catalogue");
	for(const auto & [key, progress] : spells.Struct())
	{
		const int id = readNumericKey(key);
		if((!spell_training::damageSpell(id) && spell_training::milestones(id).empty()) || spell_training::sharedSpell(id) != id || !progress.isStruct()
		   || !validProgressCounter(progress["casts"], spell_training::maxProgress) || !validProgressCounter(progress["progress"], spell_training::maxProgress)
		   || !validProgressCounter(progress["level"], spell_training::maxProgress))
			throw std::runtime_error("Invalid spell training progress");
	}
}

inline void validateCommanderClass(const JsonNode & commander)
{
	using namespace advanced_commander;
	if(commander.isNull())
		return;
	const auto & role = commander["role"];
	if(!commander.isStruct() || !validProgressCounter(role, 29) || (role.Integer() && !profile(static_cast<Role>(role.Integer())))
	   || !validProgressCounter(commander["kills"], 9999) || !validProgressCounter(commander["battleKills"], battleKillLimit))
		throw std::runtime_error("Invalid Advanced Classes commander progression");
	const auto & ancient = commander["ancient"];
	if(!ancient.isNull()
	   && (!ancient.isVector() || ancient.Vector().size() != 8
		   || std::ranges::any_of(
			   ancient.Vector(),
			   [](const auto & stat)
			   {
				   return !validProgressCounter(stat, 9999);
			   }
		   )))
		throw std::runtime_error("Invalid Advanced Classes Ancient commander statistics");
}

inline void validateState(const JsonNode & next)
{
	if(!next.isStruct() || next.Struct().size() > LIBRARY->heroh->objects.size())
		throw std::runtime_error("Invalid Advanced Classes state");
	for(const auto & [key, progress] : next.Struct())
	{
		const int id = readNumericKey(key);
		const int selected = progress["class"].Integer();
		const auto & skills = progress["skills"];
		if(id < 0 || id >= LIBRARY->heroh->objects.size() || !LIBRARY->heroh->objects[id] || !progress.isStruct() || !progress["class"].isNumber()
		   || selected < Unassigned || selected > Druid || !validProgressCounter(progress["nobilityWeek"], std::numeric_limits<int>::max())
		   || !validProgressCounter(progress["trainingBudgetUsed"], 8) || (!skills.isNull() && (!skills.isStruct() || skills.Struct().size() > rules.size())))
			throw std::runtime_error("Invalid Advanced Classes hero progression");
		validateSpellTraining(progress["spellTraining"]);
		validateSpellTraining(progress["spellTrainingBeforeBattle"]);
		validateCommanderClass(progress["commander"]);
		for(const auto & [skill, rank] : skills.Struct())
		{
			const int skillIndex = readNumericKey(skill);
			if(skillIndex < 0 || skillIndex >= rules.size() || !rank.isNumber() || rank.Integer() < master || rank.Integer() > grandmaster)
				throw std::runtime_error("Invalid Advanced Classes skill mastery");
		}
	}
}

inline void applyState(CGameState & game, const JsonNode & next)
{
	validateState(next);
	auto & progress = game.getMap().eraGameplayState["advancedClasses"];
	const auto previous = progress;
	progress = next;
	for(auto * hero : game.getMap().getObjects<CGHeroInstance>())
	{
		const auto key = heroKey(*hero);
		if(previous[key]["skills"] != next[key]["skills"])
			hero->recreateSecondarySkillsBonuses();
		const auto & before = previous[key]["commander"];
		const auto & after = next[key]["commander"];
		if(auto * commander = hero->getCommander();
		   commander && (before["role"] != after["role"] || before["kills"] != after["kills"] || before["ancient"] != after["ancient"]))
			commander->refreshAdvancedStats();
	}
}

inline void forgetRemovedMastery(CGameState & game, const CGHeroInstance & hero, SecondarySkill skill)
{
	if(!enabled(*hero.cb) || hero.getSecSkillLevel(skill) == expert)
		return;
	const auto key = heroKey(hero);
	if(!state(*hero.cb)[key]["skills"][skillKey(skill)].isNull())
		game.getMap().eraGameplayState["advancedClasses"][key]["skills"].Struct().erase(skillKey(skill));
}

}
