#pragma once

#include "../CCreatureHandler.h"
#include "../battle/Unit.h"
#include "../entities/artifact/CArtifact.h"
#include "../entities/artifact/CArtifactInstance.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapObjects/CGTownInstance.h"
#include "EraMapRulesModel.h"
#include "EraWarMachineBalance.h"
#include "EraWarMachineUpgradeRules.h"

namespace era_compat::war_machine_upgrades
{
using era_bridge::war_machine_upgrades::Machine;

inline std::optional<Machine> machineForArtifact(ArtifactID artifact)
{
	if(artifact == ArtifactID::BALLISTA)
		return Machine::BALLISTA;
	if(artifact == ArtifactID::FIRST_AID_TENT)
		return Machine::TENT;
	if(artifact == ArtifactID::AMMO_CART)
		return Machine::CART;
	return {};
}

inline bool enabled(const IGameInfoCallback & world)
{
	return map_rules::state(world)["rules"]["54"].Bool();
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["warMachineUpgrades"];
}

inline const CArtifactInstance * equipped(const CGHeroInstance & hero, ArtifactID artifact)
{
	const auto slot = hero.getArtPos(artifact, true, false);
	return slot == ArtifactPosition::PRE_FIRST ? nullptr : hero.getArt(slot);
}

inline bool activeInBattle(const IGameInfoCallback & world, const CGHeroInstance & hero, ArtifactID artifact)
{
	return !enabled(world) || !state(world)["disabled"][std::to_string(hero.id.getNum())][std::to_string(artifact.getNum())].Bool();
}

inline std::string machineKey(const CGHeroInstance & hero, const CArtifactInstance & instance)
{
	return std::to_string(hero.id.getNum()) + ":" + std::to_string(instance.getId().getNum());
}

inline int level(const IGameInfoCallback & world, const CGHeroInstance & hero, ArtifactID artifact)
{
	const auto * instance = equipped(hero, artifact);
	if(!instance)
		return 1;
	const auto stored = state(world)["levels"][machineKey(hero, *instance)].Integer();
	return static_cast<int>(std::clamp<int64_t>(stored, 1, std::numeric_limits<int>::max() / 100));
}

inline int level(const CGHeroInstance & hero, ArtifactID artifact)
{
	return level(*static_cast<const CArtifactSet &>(hero).getCallback(), hero, artifact);
}

inline bool usesUpgrade(const CGHeroInstance * hero, ArtifactID artifact)
{
	return hero && enabled(*static_cast<const CArtifactSet &>(*hero).getCallback()) && equipped(*hero, artifact);
}

inline bool isMachine(const battle::Unit & unit, CreatureID creature)
{
	return unit.creatureId() == creature && unit.unitSlot() == SlotID::WAR_MACHINES_SLOT;
}

inline bool canHeal(const battle::Unit & target)
{
	return target.isValidTarget() && !target.isClone() && !target.hasBonusOfType(BonusType::SIEGE_WEAPON)
		&& target.getAvailableHealth() < target.getTotalHealth();
}

inline bool canRestoreWithTent(const CGHeroInstance * hero)
{
	return hero && (usesUpgrade(hero, ArtifactID::FIRST_AID_TENT)
		|| war_machine_balance::enabled(*static_cast<const CArtifactSet &>(*hero).getCallback()));
}

inline int tentBudget(const CGHeroInstance & hero, int tents)
{
	return era_bridge::war_machine_upgrades::tentHealing(hero.getSecSkillLevel(SecondarySkill::FIRST_AID), level(hero, ArtifactID::FIRST_AID_TENT), tents);
}

template<class Roll>
int64_t enhancedTentBudget(const CGHeroInstance & hero, int tents, Roll && roll)
{
	const int rank = hero.getSecSkillLevel(SecondarySkill::FIRST_AID);
	const int defence = hero.getPrimSkillLevel(PrimarySkill::DEFENSE);
	const int boundedDefence = defence <= 249 ? defence : 0;
	int64_t budget = 0;
	for(int tent = 0; tent < tents; ++tent)
		budget += roll() * (rank + 1) + boundedDefence;
	return budget;
}

struct Offer
{
	int currentLevel;
	int nextLevel;
	int price;
	int remaining;
	bool heroQualified;
	bool affordable;
	ArtifactInstanceID instance;

	bool canUpgrade() const
	{
		return remaining > 0 && heroQualified && affordable;
	}
};

inline std::optional<Offer> offer(const IGameInfoCallback & world, const CGTownInstance & town, const CGHeroInstance & hero, ArtifactID artifact)
{
	const auto machine = machineForArtifact(artifact);
	if(!machine || !enabled(world) || !town.isWarMachineAvailable(artifact))
		return {};
	const auto * instance = equipped(hero, artifact);
	if(!instance)
		return {};

	const auto & usage = state(world)["towns"][std::to_string(town.id.getNum())];
	const auto remaining = usage["day"].Integer() == world.getDate(Date::DAY)
							 ? era_bridge::war_machine_upgrades::dailyTownLimit
								   - std::clamp<int64_t>(usage["count"].Integer(), 0, era_bridge::war_machine_upgrades::dailyTownLimit)
							 : era_bridge::war_machine_upgrades::dailyTownLimit;
	const auto current = level(world, hero, artifact);
	const auto next = current + 1;
	const auto basePrice = artifact.toArtifact()->getWarMachine().toCreature()->getRecruitCost(EGameResID::GOLD);
	const auto price = era_bridge::war_machine_upgrades::price(*machine, basePrice, next);
	return Offer{
		current,
		next,
		price,
		static_cast<int>(remaining),
		hero.level >= static_cast<uint32_t>(next),
		world.getResource(hero.getOwner(), EGameResID::GOLD) >= price,
		instance->getId()
	};
}
}
