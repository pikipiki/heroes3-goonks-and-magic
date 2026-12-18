#pragma once

#include "../bonuses/Limiters.h"
#include "../mapping/CMap.h"
#include "EraCampaignCreatureAttributes.h"
#include "EraEnhancedSecondarySkills.h"

namespace era_compat::monster_week
{
enum Kind
{
	Initial,
	Random,
	Resource,
	Army,
	Inferno
};

inline constexpr int statIncrease(int base)
{
	return base > 0 ? std::max(1, base / 3) : 0;
}

inline constexpr int growthIncrease(int base)
{
	return base > 0 ? std::max(1, base / 2) : 0;
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["monsterWeek"];
}

inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::enhanced_skills::enabled(world, era_bridge::WogOption::MonsterWeeks);
}

inline constexpr std::string_view bloodDragonKey = "wake-of-gods.level8units:bloodDragon";

inline int fightValueOf(std::string_view key)
{
	const auto & creatures = LIBRARY->creh->objects;
	const auto match = std::find_if(
		creatures.begin(),
		creatures.end(),
		[key](const auto & creature)
		{
			return creature && creature->getJsonKey() == key;
		}
	);
	return match == creatures.end() ? std::numeric_limits<int>::max() : (*match)->getFightValue();
}

inline int mineMultiplier(const IGameInfoCallback & world, GameResID resource)
{
	const auto & week = state(world);
	return enabled(world) && week["kind"].Integer() == Resource && week["subtype"].Integer() == resource.getNum() ? 2 : 1;
}

inline CreatureID featured(const IGameInfoCallback & world)
{
	const auto & week = state(world);
	if(!enabled(world) || !week.isStruct() || week["kind"].Integer() == Resource)
		return CreatureID::NONE;
	return CreatureID(week["subtype"].Integer());
}

inline CreatureID refugee(const IGameInfoCallback & world)
{
	if(!era_bridge::wogOptionEnabled(world, era_bridge::WogOption::MonsterWeekRefugees, true))
		return CreatureID::NONE;
	const auto id = featured(world);
	if(!id.hasValue())
		return id;
	const auto * creature = id.toCreature();
	return creature->getJsonKey() != "wake-of-gods.creatures:ghost" && creature->getFightValue() < fightValueOf(bloodDragonKey) ? id : CreatureID::NONE;
}

inline int recruitmentIncrease(const IGameInfoCallback & world, const std::vector<CreatureID> & available)
{
	const auto id = featured(world);
	if(!id.hasValue() || !vstd::contains(available, id))
		return 0;
	return growthIncrease(id.toCreature()->getGrowth());
}

inline void apply(CGameState & game, const JsonNode & next)
{
	const auto kind = next["kind"].Integer();
	const auto subtype = next["subtype"].Integer();
	const auto & creatures = LIBRARY->creh->objects;
	if(kind < Initial || kind > Inferno || !next["kind"].isNumber() || !next["subtype"].isNumber()
	   || (kind == Resource && (subtype < 0 || subtype > static_cast<int>(GameResID::GOLD)))
	   || (kind != Resource && subtype != static_cast<int>(CreatureID::NONE) && (subtype < 0 || subtype >= creatures.size() || !creatures[subtype])))
		throw std::runtime_error("Invalid monster week");

	const BonusSourceID source(BonusCustomSource(0x575F0001));
	game.globalEffects.removeBonuses(Selector::source(BonusSource::OTHER, source));
	if(kind == Resource || subtype == static_cast<int>(CreatureID::NONE))
		return;

	const CreatureID selected(next["subtype"].Integer());
	const auto * creature = selected.toCreature();
	if(!creature)
		return;

	struct Attribute
	{
		char field;
		BonusType type;
		BonusSubtypeID subtype;
	};
	const std::array attributes{
		Attribute{'A', BonusType::PRIMARY_SKILL,   BonusSubtypeID(PrimarySkill::ATTACK)                 },
		Attribute{'D', BonusType::PRIMARY_SKILL,   BonusSubtypeID(PrimarySkill::DEFENSE)                },
		Attribute{'P', BonusType::STACK_HEALTH,    {}												   },
		Attribute{'S', BonusType::STACKS_SPEED,    {}												   },
		Attribute{'M', BonusType::CREATURE_DAMAGE, BonusSubtypeID(BonusCustomSubtype::creatureDamageMin)},
		Attribute{'E', BonusType::CREATURE_DAMAGE, BonusSubtypeID(BonusCustomSubtype::creatureDamageMax)},
	};
	for(const auto & attribute : attributes)
	{
		const auto value = statIncrease(era_campaign_creature_attributes::current(game, selected, attribute.field));
		if(!value)
			continue;
		const auto add = [&](const CCreature & target)
		{
			auto bonus = std::make_shared<Bonus>(BonusDuration::PERMANENT, attribute.type, BonusSource::OTHER, value, source, attribute.subtype);
			bonus->addLimiter(std::make_shared<CCreatureTypeLimiter>(target, false));
			game.globalEffects.addNewBonus(bonus);
		};
		add(*creature);
		if(kind == Inferno)
			for(const auto upgrade : creature->upgrades)
				add(*upgrade.toCreature());
	}
}
}
