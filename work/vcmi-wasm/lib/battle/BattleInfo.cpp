/*
 * BattleInfo.cpp, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#include "StdInc.h"
#include "../era/EraWeakness45State.h"
#include "../era/EraXpTimed184Lifecycle.h"
#include "../era/EraSourceDefendState.h"
#include "../era/EraDragonFly241State.h"
#include "../era/EraStatusHealth.h"
#include "../era/EraBattleSlots.h"
#include "../era/EraHenchmanModel.h"
#include "../era/EraEnhancedSecondarySkills.h"
#include "../era/EraFieldCatapult.h"
#include "../era/EraMapRulesModel.h"
#include <tuple>
#include "../era/EraStatusHealthBonuses.h"
#include "../era/EraBridgePolicies.h"
#include "../CCreatureHandler.h"
#include "BattleInfo.h"

#include "BattleLayout.h"
#include "CObstacleInstance.h"
#include "bonuses/Limiters.h"
#include "bonuses/Updaters.h"
#include "../CStack.h"
#include "../callback/IGameInfoCallback.h"
#include "../era/EraFirstAidMagic.h"
#include "../era/EraWarMachineFleets.h"
#include "../era/EraWarMachineBalance.h"
#include "../entities/artifact/CArtifact.h"
#include "../entities/building/TownFortifications.h"
#include "../filesystem/Filesystem.h"
#include "../spells/CSpellHandler.h"
#include "../GameLibrary.h"
#include "../mapObjects/CGTownInstance.h"
#include "../texts/CGeneralTextHandler.h"
#include "../BattleFieldHandler.h"
#include "../ObstacleHandler.h"

#include <vstd/RNG.h>

VCMI_LIB_NAMESPACE_BEGIN

const SideInBattle & BattleInfo::getSide(BattleSide side) const
{
	return sides.at(side);
}

SideInBattle & BattleInfo::getSide(BattleSide side)
{
	return sides.at(side);
}

///BattleInfo
void BattleInfo::generateNewStack(uint32_t id, const CStackInstance & base, BattleSide side, const SlotID & slot, const BattleHex & position)
{
	PlayerColor owner = getSide(side).color;
	assert(!owner.isValidPlayer() || (base.getArmy() && base.getArmy()->tempOwner == owner));

	auto ret = std::make_unique<CStack>(&base, owner, id, side, slot);
	ret->initialPosition = getAvailableHex(base.getCreatureID(), side, position.toInt()); //TODO: what if no free tile on battlefield was found?
	stacks.push_back(std::move(ret));
}

void BattleInfo::generateNewStack(uint32_t id, const CStackBasicDescriptor & base, BattleSide side, const SlotID & slot, const BattleHex & position)
{
	PlayerColor owner = getSide(side).color;
	auto ret = std::make_unique<CStack>(&base, owner, id, side, slot);
	ret->initialPosition = position;
	stacks.push_back(std::move(ret));
}

void BattleInfo::localInit()
{
	for(BattleSide i : { BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		auto * armyObj = battleGetArmyObject(i);
		armyObj->battle = this;
		armyObj->attachTo(*this);
	}

	for(auto & s : stacks)
		s->localInit(this);

    // Original463234 compacts army slots, then appends145..148 machines,
    //149 towers and the WoG commander. Native storage is initiative-sorted
    //and creates machines before the army, so its vector/ID order is different.
    const auto sourceOrder=[](const CStack * stack)
    {
        const auto slot=stack->unitSlot();
        int category=4,ordinal=static_cast<int>(stack->unitId());
        if(slot.validSlot()){category=0;ordinal=slot.getNum();}
        else if(slot==SlotID::WAR_MACHINES_SLOT){category=1;ordinal=stack->creatureIndex();}
        else if(slot==SlotID::ARROW_TOWERS_SLOT)
        {
            category=2;
            // The center precedes both side towers. Side-tower source labels
            //are unproven; both have zero Sorrow acceptance and consume a draw.
            ordinal=stack->initialPosition==BattleHex::CASTLE_CENTRAL_TOWER?0
                :stack->initialPosition==BattleHex::CASTLE_UPPER_TOWER?1:2;
        }
        else if(slot==SlotID::COMMANDER_SLOT_PLACEHOLDER){category=3;ordinal=0;}
        return std::make_tuple(static_cast<int>(stack->unitSide()),category,ordinal,stack->unitId());
    };
    std::vector<CStack *> ordered;
    for(const auto & stack:stacks)ordered.push_back(stack.get());
    std::stable_sort(ordered.begin(),ordered.end(),[&](const CStack * a,const CStack * b)
        {return sourceOrder(a)<sourceOrder(b);});
    BattleSideArray<int> sourceCounts{};
    for(auto * stack:ordered)
        stack->eraMassSlot=sourceCounts.at(stack->unitSide())++;

	exportBonuses();
}


//RNG that works like H3 one
struct RandGen
{
	ui32 seed;

	void srand(ui32 s)
	{
		seed = s;
	}
	void srand(const int3 & pos)
	{
		srand(110291 * static_cast<ui32>(pos.x) + 167801 * static_cast<ui32>(pos.y) + 81569);
	}
	int rand()
	{
		seed = 214013 * seed + 2531011;
		return (seed >> 16) & 0x7FFF;
	}
	int rand(int min, int max)
	{
		if(min == max)
			return min;
		if(min > max)
			return min;
		return min + rand() % (max - min + 1);
	}
};

struct RangeGenerator
{
	class ExhaustedPossibilities : public std::exception
	{
	};

	RangeGenerator(int _min, int _max, std::function<int()> _myRand):
		min(_min),
		remainingCount(_max - _min + 1),
		remaining(remainingCount, true),
		myRand(std::move(_myRand))
	{
	}

	int generateNumber() const
	{
		if(!remainingCount)
			throw ExhaustedPossibilities();
		if(remainingCount == 1)
			return 0;
		return myRand() % remainingCount;
	}

	//get number fulfilling predicate. Never gives the same number twice.
	int getSuchNumber(const std::function<bool(int)> & goodNumberPred = nullptr)
	{
		int ret = -1;
		do
		{
			int n = generateNumber();
			int i = 0;
			for(;;i++)
			{
				assert(i < (int)remaining.size());
				if(!remaining[i])
					continue;
				if(!n)
					break;
				n--;
			}

			remainingCount--;
			remaining[i] = false;
			ret = i + min;
		} while(goodNumberPred && !goodNumberPred(ret));
		return ret;
	}

	int min;
	int remainingCount;
	std::vector<bool> remaining;
	std::function<int()> myRand;
};

std::unique_ptr<BattleInfo> BattleInfo::setupBattle(IGameInfoCallback *cb, const int3 & tile, TerrainId terrain, const BattleField & battlefieldType, BattleSideArray<const CArmedInstance *> armies, BattleSideArray<const CGHeroInstance *> heroes, const BattleLayout & layout, const CGTownInstance * town)
{
	CMP_stack cmpst;
	auto currentBattle = std::make_unique<BattleInfo>(cb, layout);

	for(auto i : { BattleSide::LEFT_SIDE, BattleSide::RIGHT_SIDE})
		currentBattle->sides[i].init(heroes[i], armies[i], i == BattleSide::RIGHT_SIDE ? town : nullptr);

	currentBattle->tile = tile;
	currentBattle->terrainType = terrain;
	currentBattle->battlefieldType = battlefieldType;
	currentBattle->round = 0;
	currentBattle->activeStack = -1;
	currentBattle->replayAllowed = false;
	if (town)
		currentBattle->townID = town->id;

	//setting up siege obstacles
	if (town && town->fortificationsLevel().wallsHealth != 0)
	{
		auto fortification = town->fortificationsLevel();

		currentBattle->si.gateState = EGateState::CLOSED;

		currentBattle->si.wallState[EWallPart::GATE] = EWallState::INTACT;

		for(const auto wall : {EWallPart::BOTTOM_WALL, EWallPart::BELOW_GATE, EWallPart::OVER_GATE, EWallPart::UPPER_WALL})
			currentBattle->si.wallState[wall] = static_cast<EWallState>(fortification.wallsHealth);

		if (fortification.citadelHealth != 0)
			currentBattle->si.wallState[EWallPart::KEEP] = static_cast<EWallState>(fortification.citadelHealth);

		if (fortification.upperTowerHealth != 0)
			currentBattle->si.wallState[EWallPart::UPPER_TOWER] = static_cast<EWallState>(fortification.upperTowerHealth);

		if (fortification.lowerTowerHealth != 0)
			currentBattle->si.wallState[EWallPart::BOTTOM_TOWER] = static_cast<EWallState>(fortification.lowerTowerHealth);
	}

	//randomize obstacles
	if (layout.obstaclesAllowed && (!town || !town->hasFort()))
 	{
		RandGen r{};
		auto ourRand = [&](){ return r.rand(); };
		r.srand(tile);
		r.rand(1,8); //battle sound ID to play... can't do anything with it here
		int tilesToBlock = r.rand(5,12);

		BattleHexArray blockedTiles;

		auto appropriateAbsoluteObstacle = [&](int id)
		{
			const auto * info = Obstacle(id).getInfo();
			return info && info->isAbsoluteObstacle && info->isAppropriate(currentBattle->terrainType, battlefieldType);
		};
		auto appropriateUsualObstacle = [&](int id)
		{
			const auto * info = Obstacle(id).getInfo();
			return info && !info->isAbsoluteObstacle && info->isAppropriate(currentBattle->terrainType, battlefieldType);
		};

		if(r.rand(1,100) <= 40) //put cliff-like obstacle
		{
			try
			{
				RangeGenerator obidgen(0, LIBRARY->obstacleHandler->size() - 1, ourRand);
				auto obstPtr = std::make_shared<CObstacleInstance>();
				obstPtr->obstacleType = CObstacleInstance::ABSOLUTE_OBSTACLE;
				obstPtr->ID = obidgen.getSuchNumber(appropriateAbsoluteObstacle);
				obstPtr->uniqueID = static_cast<si32>(currentBattle->obstacles.size());
				currentBattle->obstacles.push_back(obstPtr);

				for(const BattleHex & blocked : obstPtr->getBlockedTiles())
					blockedTiles.insert(blocked);
				tilesToBlock -= Obstacle(obstPtr->ID).getInfo()->blockedTiles.size() / 2;
			}
			catch(RangeGenerator::ExhaustedPossibilities &)
			{
				//silently ignore, if we can't place absolute obstacle, we'll go with the usual ones
				logGlobal->debug("RangeGenerator::ExhaustedPossibilities exception occurred - cannot place absolute obstacle");
			}
		}

		try
		{
			while(tilesToBlock > 0)
			{
				RangeGenerator obidgen(0, LIBRARY->obstacleHandler->size() - 1, ourRand);
				auto tileAccessibility = currentBattle->getAccessibility();
				const int obid = obidgen.getSuchNumber(appropriateUsualObstacle);
				const ObstacleInfo &obi = *Obstacle(obid).getInfo();

				auto validPosition = [&](const BattleHex & pos) -> bool
				{
					if(obi.height >= pos.getY())
						return false;
					if(pos.getX() == 0)
						return false;
					if(pos.getX() + obi.width > 15)
						return false;
					if(blockedTiles.contains(pos))
						return false;

					for(const BattleHex & blocked : obi.getBlocked(pos))
					{
						if(tileAccessibility[blocked.toInt()] == EAccessibility::UNAVAILABLE) //for ship-to-ship battlefield - exclude hardcoded unavailable tiles
							return false;
						if(blockedTiles.contains(blocked))
							return false;
						int x = blocked.getX();
						if(x <= 2 || x >= 14)
							return false;
					}

					return true;
				};

				RangeGenerator posgenerator(18, 168, ourRand);

				auto obstPtr = std::make_shared<CObstacleInstance>();
				obstPtr->ID = obid;
				obstPtr->pos = posgenerator.getSuchNumber(validPosition);
				obstPtr->uniqueID = static_cast<si32>(currentBattle->obstacles.size());
				currentBattle->obstacles.push_back(obstPtr);

				for(const BattleHex & blocked : obstPtr->getBlockedTiles())
					blockedTiles.insert(blocked);
				tilesToBlock -= static_cast<int>(obi.blockedTiles.size());
			}
		}
		catch(RangeGenerator::ExhaustedPossibilities &)
		{
			logGlobal->debug("RangeGenerator::ExhaustedPossibilities exception occurred - cannot place usual obstacle");
		}
	}

	//adding war machines
	//Checks if hero has artifact and create appropriate stack
	auto handleWarMachine = [&](BattleSide side, const ArtifactPosition & artslot, const BattleHex & hex)
	{
		const auto & hero = *heroes[side];
		const auto * warMachineArt = hero.getArt(artslot);
		const int extra = artslot == ArtifactPosition::MACH3 && layout.tacticsAllowed
			? era_compat::first_aid_magic::extraTents(*cb, hero) : 0;
		const ArtifactID artifact = warMachineArt ? warMachineArt->getType()->getId()
			: extra > 0 ? ArtifactID::FIRST_AID_TENT : ArtifactID::NONE;
		if(artifact != ArtifactID::NONE && hex.isValid())
		{
			if(artifact != ArtifactID::CATAPULT && !era_compat::war_machine_upgrades::activeInBattle(*cb, hero, artifact))
				return;
			CreatureID cre = artifact.toArtifact()->getWarMachine();

			if(cre != CreatureID::NONE)
			{
				const int count = extra + (warMachineArt ? era_compat::war_machine_fleets::owned(*cb, *warMachineArt) : 0);
				currentBattle->generateNewStack(currentBattle->nextUnitId(), CStackBasicDescriptor(cre, count), side, SlotID::WAR_MACHINES_SLOT, hex);
				const auto machine = era_compat::war_machine_upgrades::machineForArtifact(artifact);
				if(machine && warMachineArt && era_compat::war_machine_upgrades::enabled(*cb))
				{
					const auto level = era_compat::war_machine_upgrades::level(*cb, *heroes[side], artifact);
					const auto health = era_bridge::war_machine_upgrades::health(*machine, level);
					for(const auto limit : {BonusValueType::INDEPENDENT_MIN, BonusValueType::INDEPENDENT_MAX})
						currentBattle->stacks.back()->addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE,
							BonusType::STACK_HEALTH, BonusSource::OTHER, health, BonusSourceID(), BonusSubtypeID(), limit));
				}
				else if(machine && era_compat::war_machine_balance::enabled(*cb))
				{
					auto & stack = *currentBattle->stacks.back();
					const auto * creature = cre.toCreature();
					const auto adjustBase = [&](BonusType type, int difference, BonusSubtypeID subtype = {})
					{
						if(difference != 0)
							stack.addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, type,
								BonusSource::OTHER, difference, BonusSourceID(), subtype, BonusValueType::BASE_NUMBER));
					};
					if(cre == CreatureID::BALLISTA)
					{
						adjustBase(BonusType::CREATURE_DAMAGE, 4 - creature->getBaseDamageMin(), BonusSubtypeID(BonusCustomSubtype::creatureDamageMin));
						adjustBase(BonusType::CREATURE_DAMAGE, 6 - creature->getBaseDamageMax(), BonusSubtypeID(BonusCustomSubtype::creatureDamageMax));
					}
					else
						adjustBase(BonusType::STACK_HEALTH, 150 - creature->getBaseHitPoints());
				}
			}
		}
	};

	if(heroes[BattleSide::ATTACKER])
	{
		auto warMachineHexes = layout.warMachines.at(BattleSide::ATTACKER);

		handleWarMachine(BattleSide::ATTACKER, ArtifactPosition::MACH1, warMachineHexes.at(0));
		handleWarMachine(BattleSide::ATTACKER, ArtifactPosition::MACH2, warMachineHexes.at(1));
		handleWarMachine(BattleSide::ATTACKER, ArtifactPosition::MACH3, warMachineHexes.at(2));
		if(town && town->fortificationsLevel().wallsHealth > 0)
			handleWarMachine(BattleSide::ATTACKER, ArtifactPosition::MACH4, warMachineHexes.at(3));
	}

	if(heroes[BattleSide::DEFENDER])
	{
		auto warMachineHexes = layout.warMachines.at(BattleSide::DEFENDER);

		if(!town) //defending hero shouldn't receive ballista (bug #551)
			handleWarMachine(BattleSide::DEFENDER, ArtifactPosition::MACH1, warMachineHexes.at(0));
		handleWarMachine(BattleSide::DEFENDER, ArtifactPosition::MACH2, warMachineHexes.at(1));
		handleWarMachine(BattleSide::DEFENDER, ArtifactPosition::MACH3, warMachineHexes.at(2));
	}
	//war machines added

	//battleStartpos read
	for(BattleSide side : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		int formationNo = armies[side]->stacksCount() - 1;
		vstd::abetween(formationNo, 0, GameConstants::ARMY_SIZE - 1);

		int k = 0; //stack serial
		for(auto i = armies[side]->Slots().begin(); i != armies[side]->Slots().end(); i++, k++)
		{
			const BattleHex & pos = layout.units.at(side).at(k);

			if (pos.isValid())
				currentBattle->generateNewStack(currentBattle->nextUnitId(), *i->second, side, i->first, pos);
			else
				logMod->warn("Invalid battlefield layout! Failed to find position for unit %d for %s", k, side == BattleSide::ATTACKER ? "attacker" : "defender");
		}
	}

	const bool standardFieldCatapult = era_compat::map_rules::state(*cb)["rules"]["55"].Bool();
	const bool fireballFieldCatapult = !standardFieldCatapult && era_compat::war_machine_upgrades::enabled(*cb);
	if (!town && layout.tacticsAllowed && (standardFieldCatapult || fireballFieldCatapult))
	{
		for(const auto side : {BattleSide::ATTACKER, BattleSide::DEFENDER})
		{
			const auto * hero = heroes[side];
			const auto rank = hero ? hero->getSecSkillLevel(SecondarySkill::BALLISTICS) : 0;
			const auto position = layout.warMachines.at(side).at(3);
			if(rank <= 0 || !position.isValid() || !era_compat::war_machine_upgrades::activeInBattle(*cb, *hero, ArtifactID::CATAPULT))
				continue;

			currentBattle->generateNewStack(currentBattle->nextUnitId(),
				CStackBasicDescriptor(CreatureID::CATAPULT, fireballFieldCatapult ? 1 : rank),
				side, SlotID::WAR_MACHINES_SLOT, position);
			auto & stack = *currentBattle->stacks.back();
			if (fireballFieldCatapult)
			{
				const auto addFixedBonus = [&](BonusType type, int amount, BonusSubtypeID subtype = BonusSubtypeID())
				{
					for (const auto limit : {BonusValueType::INDEPENDENT_MIN, BonusValueType::INDEPENDENT_MAX})
						stack.addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, type, BonusSource::OTHER,
							amount, era_compat::war_machines::fireballCatapultSource(), subtype, limit));
				};
				addFixedBonus(BonusType::CREATURE_DAMAGE, 5, BonusSubtypeID(BonusCustomSubtype::creatureDamageMin));
				addFixedBonus(BonusType::CREATURE_DAMAGE, 200, BonusSubtypeID(BonusCustomSubtype::creatureDamageMax));
				addFixedBonus(BonusType::STACK_HEALTH, 500 + static_cast<int>(hero->level) * 50 + rank * rank * 50);
				addFixedBonus(BonusType::SHOTS, 1 << rank);
				continue;
			}

			const auto add = [&stack](BonusType type, int value, BonusSubtypeID subtype = BonusSubtypeID())
			{
				stack.addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, type, BonusSource::SECONDARY_SKILL,
					value, era_compat::war_machines::fieldCatapultSource(), subtype));
			};
			add(BonusType::CREATURE_DAMAGE, 5, BonusSubtypeID(BonusCustomSubtype::creatureDamageMin));
			add(BonusType::CREATURE_DAMAGE, 10 + hero->getPrimSkillLevel(PrimarySkill::ATTACK)
				+ hero->getPrimSkillLevel(PrimarySkill::DEFENSE), BonusSubtypeID(BonusCustomSubtype::creatureDamageMax));
			add(BonusType::STACK_HEALTH, 250 - CreatureID(CreatureID::CATAPULT).toCreature()->getMaxHealth());
			add(BonusType::ENEMY_DEFENCE_REDUCTION, 50);
		}
	}

	//adding commanders
	for(BattleSide i : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		if (heroes[i] && heroes[i]->getCommander() && heroes[i]->getCommander()->alive)
		{
			currentBattle->generateNewStack(currentBattle->nextUnitId(), *heroes[i]->getCommander(), i, SlotID::COMMANDER_SLOT_PLACEHOLDER, layout.commanders.at(i));
		}
	}

	// Henchmen have their own battlefield identity and never occupy an army slot.
	if(era_compat::henchmen::enabled(*cb))
	for(BattleSide side : {BattleSide::ATTACKER,BattleSide::DEFENDER})
	{
		const auto * hero=heroes[side];
		if(!hero||!hero->henchman.stack||!hero->henchman.alive)continue;
		const bool bank=layout.units.at(BattleSide::ATTACKER).at(0).getX()>2;
		const auto proposed=era_bridge::henchmen::proposedPosition(side==BattleSide::ATTACKER,
			bank,town!=nullptr,hero->henchman.stack->getType()->isDoubleWide());
		currentBattle->generateNewStack(currentBattle->nextUnitId(),*hero->henchman.stack,side,
			SlotID::HENCHMAN_SLOT_PLACEHOLDER,BattleHex(proposed));
		auto * actor=currentBattle->stacks.back().get();
		const auto extra=era_compat::henchmen::stats(*hero,cb->getDate(Date::DAY));
		const auto add=[&](BonusType type,int value,BonusSubtypeID subtype=BonusSubtypeID())
		{
			if(value)actor->addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE,type,
				BonusSource::CREATURE_ABILITY,value,BonusSourceID(),subtype));
		};
		add(BonusType::PRIMARY_SKILL,extra.attack,BonusSubtypeID(PrimarySkill::ATTACK));
		add(BonusType::PRIMARY_SKILL,extra.defence,BonusSubtypeID(PrimarySkill::DEFENSE));
		add(BonusType::CREATURE_DAMAGE,extra.minimumDamage,BonusSubtypeID(BonusCustomSubtype::creatureDamageMin));
		add(BonusType::CREATURE_DAMAGE,extra.maximumDamage,BonusSubtypeID(BonusCustomSubtype::creatureDamageMax));
		add(BonusType::STACK_HEALTH,extra.health);add(BonusType::STACKS_SPEED,extra.speed);
		if(era_compat::henchmen::settings(*cb).banner
			&&cb->getSettings().getBoolean(EGameSettings::MODULE_STACK_EXPERIENCE)
			&&era_compat::henchmen::bannerStyle(*hero)==8)
			add(BonusType::ADDITIONAL_RETALIATION,2);
		const auto casts=hero->henchman.stack->valOfBonuses(BonusType::CASTS);
		add(BonusType::CASTS,era_bridge::henchmen::extraSpellCasts(
			hero->getPrimSkillLevel(PrimarySkill::KNOWLEDGE),casts,era_compat::henchmen::settings(*cb)));
	}

	if (currentBattle->townID.hasValue())
	{
		if (currentBattle->getDefendedTown()->fortificationsLevel().citadelHealth != 0)
			currentBattle->generateNewStack(currentBattle->nextUnitId(), CStackBasicDescriptor(CreatureID::ARROW_TOWERS, 1), BattleSide::DEFENDER, SlotID::ARROW_TOWERS_SLOT, BattleHex::CASTLE_CENTRAL_TOWER);

		if (currentBattle->getDefendedTown()->fortificationsLevel().upperTowerHealth != 0)
			currentBattle->generateNewStack(currentBattle->nextUnitId(), CStackBasicDescriptor(CreatureID::ARROW_TOWERS, 1), BattleSide::DEFENDER, SlotID::ARROW_TOWERS_SLOT, BattleHex::CASTLE_UPPER_TOWER);

		if (currentBattle->getDefendedTown()->fortificationsLevel().lowerTowerHealth != 0)
			currentBattle->generateNewStack(currentBattle->nextUnitId(), CStackBasicDescriptor(CreatureID::ARROW_TOWERS, 1), BattleSide::DEFENDER, SlotID::ARROW_TOWERS_SLOT, BattleHex::CASTLE_BOTTOM_TOWER);

		//Moat generating is done on server
	}

	if(era_bridge::enhanced_skills::enabled(*cb, era_bridge::WogOption::EnhancedNavigation))
		for(const auto & stack : currentBattle->stacks)
		{
			const auto * hero = heroes[stack->unitSide()];
			const auto rank = hero && hero->inBoat() ? hero->getSecSkillLevel(SecondarySkill::NAVIGATION) : 0;
			if(rank)
				for(const auto skill : {PrimarySkill::ATTACK, PrimarySkill::DEFENSE})
					stack->addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, BonusType::PRIMARY_SKILL,
						BonusSource::SECONDARY_SKILL, rank, BonusSourceID(SecondarySkill(SecondarySkill::NAVIGATION)), BonusSubtypeID(skill)));
		}

	std::stable_sort(currentBattle->stacks.begin(), currentBattle->stacks.end(), [cmpst](const auto & left, const auto & right){ return cmpst(left.get(), right.get());});

	auto neutral = std::make_shared<CreatureAlignmentLimiter>(EAlignment::NEUTRAL);
	auto good = std::make_shared<CreatureAlignmentLimiter>(EAlignment::GOOD);
	auto evil = std::make_shared<CreatureAlignmentLimiter>(EAlignment::EVIL);

	const auto * bgInfo = LIBRARY->battlefields()->getById(battlefieldType);

	for(const std::shared_ptr<Bonus> & bonus : bgInfo->bonuses)
	{
		currentBattle->addNewBonus(bonus);
	}

	//native terrain bonuses
	auto nativeTerrain = std::make_shared<AllOfLimiter>();
	nativeTerrain->add(std::make_shared<TerrainLimiter>());
	nativeTerrain->add(std::make_shared<CreatureLevelLimiter>()); // creature only limiter - exclude hero

	currentBattle->addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, BonusType::STACKS_SPEED, BonusSource::TERRAIN_NATIVE, 1,  BonusSourceID())->addLimiter(nativeTerrain));
	currentBattle->addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, BonusType::PRIMARY_SKILL, BonusSource::TERRAIN_NATIVE, 1, BonusSourceID(), BonusSubtypeID(PrimarySkill::ATTACK))->addLimiter(nativeTerrain));
	currentBattle->addNewBonus(std::make_shared<Bonus>(BonusDuration::ONE_BATTLE, BonusType::PRIMARY_SKILL, BonusSource::TERRAIN_NATIVE, 1, BonusSourceID(), BonusSubtypeID(PrimarySkill::DEFENSE))->addLimiter(nativeTerrain));
	//////////////////////////////////////////////////////////////////////////

	//tactics
	BattleSideArray<int> battleRepositionHex = {};
	BattleSideArray<int> battleRepositionHexBlock = {};
	for(auto i : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		if(heroes[i])
		{
			if(heroes[i]->tacticFormationEnabled)
				battleRepositionHex[i] += heroes[i]->valOfBonuses(BonusType::BEFORE_BATTLE_REPOSITION);
			battleRepositionHexBlock[i] += heroes[i]->valOfBonuses(BonusType::BEFORE_BATTLE_REPOSITION_BLOCK);
		}
	}
	int tacticsSkillDiffAttacker = battleRepositionHex[BattleSide::ATTACKER] - battleRepositionHexBlock[BattleSide::DEFENDER];
	int tacticsSkillDiffDefender = battleRepositionHex[BattleSide::DEFENDER] - battleRepositionHexBlock[BattleSide::ATTACKER];

	/* for current tactics, we need to choose one side, so, we will choose side when first - second > 0, and ignore sides
	   when first - second <= 0. If there will be situations when both > 0, attacker will be chosen. Anyway, in OH3 this
	   will not happen because tactics block opposite tactics on same value.
	   TODO: For now, it is an error to use BEFORE_BATTLE_REPOSITION bonus without counterpart, but it can be changed if
	   double tactics will be implemented.
	*/

	if(layout.tacticsAllowed)
	{
		if(tacticsSkillDiffAttacker > 0 && tacticsSkillDiffDefender > 0)
			logGlobal->warn("Double tactics is not implemented, only attacker will have tactics!");
		if(tacticsSkillDiffAttacker > 0)
		{
			currentBattle->tacticsSide = BattleSide::ATTACKER;
			//bonus specifies distance you can move beyond base row; this allows 100% compatibility with HMM3 mechanics
			currentBattle->tacticDistance = 1 + tacticsSkillDiffAttacker;
		}
		else if(tacticsSkillDiffDefender > 0)
		{
			currentBattle->tacticsSide = BattleSide::DEFENDER;
			//bonus specifies distance you can move beyond base row; this allows 100% compatibility with HMM3 mechanics
			currentBattle->tacticDistance = 1 + tacticsSkillDiffDefender;
		}
		else
			currentBattle->tacticDistance = 0;
	}

	return currentBattle;
}

const CGHeroInstance * BattleInfo::getHero(const PlayerColor & player) const
{
	for(const auto & side : sides)
		if(side.color == player)
			return side.getHero();

	logGlobal->error("Player %s is not in battle!", player.toString());
	return nullptr;
}

BattleSide BattleInfo::whatSide(const PlayerColor & player) const
{
	for(auto i : {BattleSide::ATTACKER, BattleSide::DEFENDER})
		if(sides[i].color == player)
			return i;

	logGlobal->warn("BattleInfo::whatSide: Player %s is not in battle!", player.toString());
	return BattleSide::NONE;
}

CStack * BattleInfo::getStack(int stackID, bool onlyAlive)
{
	return const_cast<CStack *>(battleGetStackByID(stackID, onlyAlive));
}

BattleInfo::BattleInfo(IGameInfoCallback *cb, const BattleLayout & layout):
	BattleInfo(cb)
{
	*this->layout = layout;
}

BattleInfo::BattleInfo(IGameInfoCallback *cb)
	:CBonusSystemNode(BonusNodeType::BATTLE_WIDE),
	GameCallbackHolder(cb),
	sides({SideInBattle(cb), SideInBattle(cb)}),
	layout(std::make_unique<BattleLayout>()),
	round(-1),
	activeStack(-1),
	tile(-1,-1,-1),
	battlefieldType(BattleField::NONE),
	tacticsSide(BattleSide::NONE),
	tacticDistance(0)
{
}

BattleLayout BattleInfo::getLayout() const
{
	return *layout;
}

BattleID BattleInfo::getBattleID() const
{
	return battleID;
}

const IBattleInfo * BattleInfo::getBattle() const
{
	return this;
}

std::optional<PlayerColor> BattleInfo::getPlayerID() const
{
	return std::nullopt;
}

BattleInfo::~BattleInfo()
{
	stacks.clear();

	for(auto i : {BattleSide::ATTACKER, BattleSide::DEFENDER})
		if(auto * _armyObj = battleGetArmyObject(i))
			_armyObj->battle = nullptr;
}

int32_t BattleInfo::getActiveStackID() const
{
	return activeStack;
}

TStacks BattleInfo::getStacksIf(const TStackFilter & predicate) const
{
	TStacks ret;
	for (const auto & stack : stacks)
		if (predicate(stack.get()))
			ret.push_back(stack.get());
	return ret;
}

battle::Units BattleInfo::getUnitsIf(const battle::UnitFilter & predicate) const
{
	battle::Units ret;
	for (const auto & stack : stacks)
		if (predicate(stack.get()))
			ret.push_back(stack.get());
	return ret;
}


BattleField BattleInfo::getBattlefieldType() const
{
	return battlefieldType;
}

TerrainId BattleInfo::getTerrainType() const
{
	return terrainType;
}

IBattleInfo::ObstacleCList BattleInfo::getAllObstacles() const
{
	ObstacleCList ret;

	for(const auto & obstacle : obstacles)
		ret.push_back(obstacle);

	return ret;
}

PlayerColor BattleInfo::getSidePlayer(BattleSide side) const
{
	return getSide(side).color;
}

const CArmedInstance * BattleInfo::getSideArmy(BattleSide side) const
{
	return getSide(side).getArmy();
}

const CGHeroInstance * BattleInfo::getSideHero(BattleSide side) const
{
	return getSide(side).getHero();
}

uint8_t BattleInfo::getTacticDist() const
{
	return tacticDistance;
}

BattleSide BattleInfo::getTacticsSide() const
{
	return tacticsSide;
}

int32_t BattleInfo::getRound() const
{
	return round;
}

const CGTownInstance * BattleInfo::getDefendedTown() const
{
	if (townID.hasValue())
		return cb->getTown(townID);
	return nullptr;
}

EWallState BattleInfo::getWallState(EWallPart partOfWall) const
{
	return si.wallState.at(partOfWall);
}

EGateState BattleInfo::getGateState() const
{
	return si.gateState;
}

int32_t BattleInfo::getCastSpells(BattleSide side) const
{
	return getSide(side).castSpellsCount;
}

int32_t BattleInfo::getEnchanterCounter(BattleSide side) const
{
	return getSide(side).enchanterCounter;
}

const IBonusBearer * BattleInfo::getBonusBearer() const
{
	return this;
}

int64_t BattleInfo::getActualDamage(const DamageRange & damage, int32_t attackerCount, vstd::RNG & rng) const
{
	if(damage.min != damage.max)
	{
		int64_t sum = 0;

		auto howManyToAv = std::min<int32_t>(10, attackerCount);

		for(int32_t g = 0; g < howManyToAv; ++g)
			sum += rng.nextInt64(damage.min, damage.max);

		return sum / howManyToAv;
	}
	else
	{
		return damage.min;
	}
}

int3 BattleInfo::getLocation() const
{
	return tile;
}

std::vector<SpellID> BattleInfo::getUsedSpells(BattleSide side) const
{
	return getSide(side).usedSpellsHistory;
}

void BattleInfo::nextRound()
{
	for(auto i : {BattleSide::ATTACKER, BattleSide::DEFENDER})
	{
		sides.at(i).castSpellsCount = 0;
		vstd::amax(--sides.at(i).enchanterCounter, 0);
	}
	round += 1;

	for(auto & s : stacks)
	{
        const bool sourceHealth=era_compat::sourceStatusUsesProfile(*s);
        const int oldMaximum=s->getMaxHealth();
        // Original446EDA expires statuses first, then446F11 advances poison.
        era_compat::sourceWeakness45AdvanceLocal(*s,tacticDistance>0);
        era_compat::advanceXpTimed184Local(*s,tacticDistance>0);
        s->reduceBonusDurations(Bonus::NTurns);
        if(sourceHealth && s->alive())
        {
            auto poison=s->getLocalBonus(Selector::source(BonusSource::SPELL_EFFECT,SpellID(SpellID::POISON))
                .And(Selector::type()(BonusType::STACK_HEALTH)));
            const bool imposedBeforeFirstRound=round==1&&s->getLocalBonus(
                Selector::type()(BonusType::ERA_SOURCE_STATUS_HEALTH)
                    .And(Selector::source(BonusSource::SPELL_EFFECT,SpellID(SpellID::POISON))));
            if(poison&&!imposedBeforeFirstRound)
            {
                poison->val=-::era_bridge::sourcePoisonNextPercent(-poison->val);
                s->nodeHasChanged();
            }
            s->health.sourceMaximumChanged(oldMaximum);
        }
        s->afterNewRound();
	}

	for(auto & obst : obstacles)
		obst->battleTurnPassed();
}

void BattleInfo::nextTurn(uint32_t unitId, BattleUnitTurnReason reason)
{
	activeStack = unitId;

	CStack * st = getStack(activeStack);

	if (reason != BattleUnitTurnReason::UNIT_SPELLCAST)
	{
		//remove bonuses that last until when stack gets new turn
		st->removeBonusesRecursive(Bonus::UntilGetsTurn);
	}

	st->afterGetsTurn(reason);
}

void BattleInfo::addUnit(uint32_t id, const JsonNode & data)
{
	battle::UnitInfo info;
	info.load(id, data);
	CStackBasicDescriptor base(info.type, info.count);

	PlayerColor owner = getSidePlayer(info.side);

	auto ret = std::make_unique<CStack>(&base, owner, info.id, info.side, SlotID::SUMMONED_SLOT_PLACEHOLDER);
	ret->initialPosition = info.position;
    std::vector<::era_bridge::BattleSlotState> sourceSlots;
    for(const auto & existing:stacks)
        if(existing->unitSide()==info.side)
            sourceSlots.push_back({existing->eraMassSlot,
                existing->alive() && !existing->isGhost(),existing->summoned});
    const bool sourceSlotsActive=CResourceHandler::get()->existsResource(JsonPath::builtin("config/era-bridge-status-attacks"));
    int assignedSlot=0;
    if(sourceSlotsActive)
    {
        assignedSlot=::era_bridge::allocateBattleSlot(sourceSlots).slot;
        for(auto & existing:stacks)
            if(existing->unitSide()==info.side && existing->eraMassSlot==assignedSlot)
            {
                // Native IDs remain unique while ERA overwrites this array
                // position. The retired unit is logically gone, including its
                // clone ownership link; copied unit-state packets cannot revive it.
                existing->eraMassSlot=-2;
                for(auto & original:stacks)
                    if(original->cloneID==existing->unitId())original->cloneID=-1;
            }
    }
    else
        for(const auto & existing:sourceSlots)assignedSlot=std::max(assignedSlot,existing.slot+1);
    ret->eraMassSlot=assignedSlot;
	stacks.push_back(std::move(ret));
	stacks.back()->localInit(this);
	stacks.back()->summoned = info.summoned;
}

void BattleInfo::moveUnit(uint32_t id, const BattleHex & destination)
{
	auto * sta = getStack(id);
	if(!sta)
	{
		logGlobal->error("Cannot find stack %d", id);
		return;
	}
	sta->position = destination;
	//Bonuses can be limited by unit placement, so, change tree version 
	//to force updating a bonus. TODO: update version only when such bonuses are present
	nodeHasChanged();
}

void BattleInfo::setUnitState(uint32_t id, const JsonNode & data, int64_t healthDelta)
{
	CStack * changedStack = getStack(id, false);
	if(!changedStack)
		throw std::runtime_error("Invalid unit id in BattleInfo update");

	if(!changedStack->alive() && healthDelta > 0)
	{
		//checking if we resurrect a stack that is under a living stack
		auto accessibility = getAccessibility();

		if(!accessibility.accessible(changedStack->getPosition(), changedStack))
		{
			logNetwork->error("Cannot resurrect %s because hex %d is occupied!", changedStack->nodeName(), changedStack->getPosition());
			return; //position is already occupied
		}
	}

	bool killed = (-healthDelta) >= changedStack->getAvailableHealth();//todo: check using alive state once rebirth will be handled separately

	bool resurrected = !changedStack->alive() && healthDelta > 0;

	//applying changes
	changedStack->load(data);
    // Same injury packet on server/client; the transient flag is deliberately
    // not part of CUnitState serialization. Full sourceB block never sets it.
    if(healthDelta<0 || (data["eraSourceXpDamageEntered"].isBool()&&data["eraSourceXpDamageEntered"].Bool()))
        era_compat::wakeXpTimed184Local(*changedStack);
    if(killed)era_compat::clearXpTimed184OnDeath(*changedStack);


	if(healthDelta < 0)
	{
		changedStack->removeBonusesRecursive(Bonus::UntilBeingAttacked);
	}

	if(healthDelta < 0)
	{
		changedStack->nodeHasChanged();	//bonuses with TIMES_STACK_SIZE updater may change
	}

	resurrected = resurrected || (killed && changedStack->alive());

	if(killed)
	{
        era_compat::sourceWeakness45ClearOnDeathLocal(*changedStack);
		if(changedStack->cloneID >= 0)
		{
			//remove clone as well
			CStack * clone = getStack(changedStack->cloneID);
			if(clone)
				clone->makeGhost();

			changedStack->cloneID = -1;
		}
	}

    // Original clone lifetime is the private +0x2C counter, independent of
    // the spell slots cleared on death. Keep its native lifetime carrier for
    // the source post-event rebirth decision, without renewing its duration.
    const bool deferredEraClone = changedStack->isClone()
        && era_compat::Policies::get().rebirth(changedStack->creatureId().toCreature()->getJsonKey()).has_value();
	if(resurrected || killed)
	{
		//removing all spells effects
		auto selector = [deferredEraClone](const Bonus * b)
		{
			if(deferredEraClone && b->type == BonusType::NONE
                && b->source == BonusSource::SPELL_EFFECT
                && b->sid == BonusSourceID(SpellID(SpellID::CLONE))
                && b->duration == BonusDuration::N_TURNS)
                return false;
			//Special case: DISRUPTING_RAY is absolutely permanent
			return b->source == BonusSource::SPELL_EFFECT && b->sid.as<SpellID>().toSpell()->isPersistent();
		};
		changedStack->removeBonusesRecursive(selector);
	}

    // Preserve ownership through the ERA post-sequence decision. Successful
    // revival keeps hasClone() true; failed revival's REMOVE clears the link.
	if(!changedStack->alive() && changedStack->isClone() && !deferredEraClone)
	{
		for(auto & s : stacks)
		{
			if(s->cloneID == changedStack->unitId())
				s->cloneID = -1;
		}
	}
}

void BattleInfo::removeUnit(uint32_t id)
{
	std::set<uint32_t> ids;
	ids.insert(id);

	while(!ids.empty())
	{
		auto toRemoveId = *ids.begin();
		auto * toRemove = getStack(toRemoveId, false);

		if(!toRemove)
		{
			logGlobal->error("Cannot find stack %d", toRemoveId);
			return;
		}

		if(!toRemove->ghost)
		{
			toRemove->onRemoved();
			toRemove->detachFromAll();

			//stack may be removed instantly (not being killed first)
			//handle clone remove also here
			if(toRemove->cloneID >= 0)
			{
				ids.insert(toRemove->cloneID);
				toRemove->cloneID = -1;
			}

			//cleanup remaining clone links if any
			for(const auto & s : stacks)
			{
				if(s->cloneID == toRemoveId)
					s->cloneID = -1;
			}
		}

		ids.erase(toRemoveId);
	}
}

void BattleInfo::updateUnit(uint32_t id, const JsonNode & data)
{
	//TODO
}

void BattleInfo::addUnitBonus(uint32_t id, const std::vector<Bonus> & bonus)
{
	CStack * sta = getStack(id, false);

	if(!sta)
	{
		logGlobal->error("Cannot find stack %d", id);
		return;
	}

    const bool oldProfile=era_compat::sourceStatusUsesProfile(*sta);
    const int oldMaximum=sta->getMaxHealth();
    for(const Bonus & b : bonus)
        addOrUpdateUnitBonus(sta,b,true);
    if(oldProfile && era_compat::sourceStatusUsesProfile(*sta))
        sta->health.sourceMaximumChanged(oldMaximum);
}

void BattleInfo::updateUnitBonus(uint32_t id, const std::vector<Bonus> & bonus)
{
	CStack * sta = getStack(id, false);

	if(!sta)
	{
		logGlobal->error("Cannot find stack %d", id);
		return;
	}

    const bool oldProfile=era_compat::sourceStatusUsesProfile(*sta);
    const int oldMaximum=sta->getMaxHealth();
    for(const Bonus & b : bonus)
        addOrUpdateUnitBonus(sta,b,false);
    if(oldProfile && era_compat::sourceStatusUsesProfile(*sta))
        sta->health.sourceMaximumChanged(oldMaximum);
}

void BattleInfo::removeUnitBonus(uint32_t id, const std::vector<Bonus> & bonus)
{
	CStack * sta = getStack(id, false);

	if(!sta)
	{
		logGlobal->error("Cannot find stack %d", id);
		return;
	}

    const bool oldProfile=era_compat::sourceStatusUsesProfile(*sta);
    const int oldMaximum=sta->getMaxHealth();
    era_compat::dragonFly241BeforeRemoval(*sta,bonus);
	for(const Bonus & one : bonus)
	{
		auto selector = [one](const Bonus * b)
		{
            const auto sourceDefend=era_compat::sourceDefendRemovalIdentity(one,*b);
            if(sourceDefend && !*sourceDefend)return false;
            const auto source45=era_compat::sourceWeakness45RemovalIdentity(one,*b);
            if(source45 && !*source45)return false;
            const auto source241=era_compat::dragonFly241RemovalIdentity(one,*b);
            if(source241 && !*source241)return false;
            const auto sourceTimed=era_compat::xpTimed184RemovalIdentity(one,*b);
            if(sourceTimed && !*sourceTimed)return false;
			//compare everything but turnsRemain, limiter and propagator
			return one.duration == b->duration
			&& one.type == b->type
			&& one.subtype == b->subtype
			&& one.source == b->source
			&& one.val == b->val
			&& one.sid == b->sid
			&& one.valType == b->valType
			&& one.effectRange == b->effectRange;
		};
        sta->removeBonusesRecursive(selector);
    }
    if(oldProfile && era_compat::sourceStatusUsesProfile(*sta))
        sta->health.sourceMaximumChanged(oldMaximum);
}

uint32_t BattleInfo::nextUnitId() const
{
	return static_cast<uint32_t>(stacks.size());
}

void BattleInfo::addOrUpdateUnitBonus(CStack * sta, const Bonus & value, bool forceAdd)
{
    const auto source184UpdateCompatible=[&value](const Bonus*b)
    {
        if(era_compat::sourceTimedOwnedTag(value.stacking)||era_compat::sourceTimedOwnedTag(b->stacking)
            ||era_bridge::weakness45OwnedTag(value.stacking)||era_bridge::weakness45OwnedTag(b->stacking))
            return value.stacking==b->stacking;
        return true;
    };
	if(forceAdd || !sta->hasBonus(Selector::source(BonusSource::SPELL_EFFECT, value.sid).And(Selector::typeSubtypeValueType(value.type, value.subtype, value.valType)).And(source184UpdateCompatible)))
	{
		//no such effect or cumulative - add new
		logBonus->trace("%s receives a new bonus: %s", sta->nodeName(), value.Description(nullptr));
		sta->addNewBonus(std::make_shared<Bonus>(value));
	}
	else
	{
		logBonus->trace("%s updated bonus: %s", sta->nodeName(), value.Description(nullptr));

		for(const auto & stackBonus : sta->getExportedBonusList()) //TODO: optimize
		{
			if(stackBonus->source == value.source && stackBonus->sid == value.sid && stackBonus->type == value.type && stackBonus->subtype == value.subtype && stackBonus->valType == value.valType && source184UpdateCompatible(stackBonus.get()))
			{
				stackBonus->turnsRemain = std::max(stackBonus->turnsRemain, value.turnsRemain);
                if(value.type==BonusType::POISON && value.val==50
                    && sta->hasBonusOfType(BonusType::ERA_SOURCE_STATUS_HEALTH)
                    && (stackBonus->val==30 || stackBonus->val==50))
                    stackBonus->val=50;
			}
		}
		sta->nodeHasChanged();
	}
}

void BattleInfo::setWallState(EWallPart partOfWall, EWallState state)
{
	si.wallState[partOfWall] = state;
}

void BattleInfo::addObstacle(const ObstacleChanges & changes)
{
	auto obstacle = std::make_shared<SpellCreatedObstacle>();
	obstacle->fromInfo(changes);
	obstacles.push_back(obstacle);
}

void BattleInfo::updateObstacle(const ObstacleChanges& changes)
{
	auto changedObstacle = std::make_shared<SpellCreatedObstacle>();
	changedObstacle->fromInfo(changes);

	for(auto & obstacle : obstacles)
	{
		if(obstacle->uniqueID == changes.id) // update this obstacle
		{
			auto * spellObstacle = dynamic_cast<SpellCreatedObstacle *>(obstacle.get());
			assert(spellObstacle);

			// Currently we only support to update the "revealed" property
			spellObstacle->revealed = changedObstacle->revealed;

			break;
		}
	}
}

void BattleInfo::removeObstacle(uint32_t id)
{
	for(int i=0; i < obstacles.size(); ++i)
	{
		if(obstacles[i]->uniqueID == id) //remove this obstacle
		{
			obstacles.erase(obstacles.begin() + i);
			break;
		}
	}
}

CArmedInstance * BattleInfo::battleGetArmyObject(BattleSide side) const
{
	return const_cast<CArmedInstance*>(CBattleInfoEssentials::battleGetArmyObject(side));
}

CGHeroInstance * BattleInfo::battleGetFightingHero(BattleSide side) const
{
	return const_cast<CGHeroInstance*>(CBattleInfoEssentials::battleGetFightingHero(side));
}

void BattleInfo::postDeserialize()
{
	for (const auto & unit : stacks)
		unit->postDeserialize(getSideArmy(unit->unitSide()));
}

#if SCRIPTING_ENABLED
scripting::Pool * BattleInfo::getContextPool() const
{
	//this is real battle, use global scripting context pool
	//TODO: make this line not ugly
	return battleGetFightingHero(BattleSide::ATTACKER)->cb->getGlobalContextPool();
}
#endif

bool CMP_stack::operator()(const battle::Unit * a, const battle::Unit * b) const
{
	switch(phase)
	{
	case 0: //catapult moves after turrets
		return a->creatureIndex() > b->creatureIndex(); //catapult is 145 and turrets are 149
	case 1:
	case 2:
	case 3:
		{
			int as = a->getInitiative(turn);
			int bs = b->getInitiative(turn);

			if(as != bs)
				return as > bs;

			if(a->unitSide() == b->unitSide())
				return a->unitSlot() < b->unitSlot();

			return (a->unitSide() == side || b->unitSide() == side)
				? a->unitSide() != side
				: a->unitSide() < b->unitSide();
			}
	default:
		assert(false);
		return false;
	}

	assert(false);
	return false;
}

CMP_stack::CMP_stack(int Phase, int Turn, BattleSide Side):
	phase(Phase), 
	turn(Turn), 
	side(Side) 
{
}

VCMI_LIB_NAMESPACE_END
