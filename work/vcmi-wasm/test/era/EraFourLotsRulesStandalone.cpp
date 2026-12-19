#include "RuntimeTestInput.h"
#include "era/EraBountyRules.h"
#include "era/EraEspionageRules.h"
#include "era/EraKarmicBattleRules.h"
#include "era/EraPiercingShotRules.h"
#include "era/EraSorceryRemoteVisitRules.h"
#include "era/EraTrainingSiteRules.h"

#include <cassert>
#include <cstdlib>
#include <utility>

namespace
{
void checkBounty()
{
	namespace bounty = era_bridge::bounty;
	assert(bounty::maxBands(runtimeInput(36), 36, 1) == 1);
	assert(bounty::maxBands(runtimeInput(252), 252, 2) == 8);
	assert(bounty::reward(runtimeInput(8)) == 1500);
	assert(bounty::sourceCreature(runtimeInput(8), 8) == 123);
	assert(bounty::sourceCreature(runtimeInput(9), 8) == 125);
	assert(bounty::sourceCreature(runtimeInput(8), 9) == 127);
	assert(bounty::sourceCreature(runtimeInput(9), 9) == 129);
	assert(bounty::sourceCreature(runtimeInput(0), 0) == 0);
	assert(bounty::growthLimit(runtimeInput(2)) == 3);
	assert(bounty::growthLimit(runtimeInput(7)) == 0);
	assert(bounty::spellDraws(runtimeInput(2)) == 1);
	assert(bounty::spellDraws(runtimeInput(6)) == 3);
	assert(bounty::spellLevelLimit(runtimeInput(1), 0) == 2);
	assert(bounty::spellLevelLimit(runtimeInput(3), 3) == 3);
	assert(bounty::spellLevelLimit(runtimeInput(12), 3) == 5);
}

void checkEspionage()
{
	namespace espionage = era_bridge::espionage;
	assert(espionage::travelDays(runtimeInput(espionage::Assignment::Infiltrating)) == 3);
	assert(espionage::travelDays(runtimeInput(espionage::Assignment::Protecting)) == 1);
	assert(espionage::risk(runtimeInput(51), 2, {.fort = 3, .sameFaction = true, .counterspy = true}, 1) == 98);
	assert(espionage::succeedsThrough(runtimeInput(espionage::Mission::Spell), 4) == 50);
	assert(espionage::succeedsThrough(runtimeInput(espionage::Mission::Report), 0) == 95);
	assert(espionage::succeedsThrough(runtimeInput(espionage::Mission::Resource), 0) == 90);
	assert(espionage::succeedsThrough(runtimeInput(espionage::Mission::Sabotage), 0) == 60);
	assert(!espionage::exposed(runtimeInput(espionage::Mission::Sabotage), 90, 0));
	assert(espionage::exposed(runtimeInput(espionage::Mission::Sabotage), 91, 0));
	assert(espionage::stolen(runtimeInput(10000), 2, true) == 600);
	assert(espionage::casualtyCount(runtimeInput(12), 4, false) == 2);
	const auto exposureAfterRetry = espionage::attemptSabotage(
		[](int, int)
		{
			return runtimeInput(7);
		},
		[score = 60]() mutable
		{
			return std::exchange(score, 91);
		},
		[](int)
		{
			return false;
		}
	);
	assert(exposureAfterRetry.building == 11);
	assert(espionage::exposed(runtimeInput(espionage::Mission::Sabotage), exposureAfterRetry.score, 0));
	const auto noBuilding = espionage::attemptSabotage(
		[](int, int)
		{
			return runtimeInput(0);
		},
		[]
		{
			return 60;
		},
		[](int)
		{
			return false;
		}
	);
	assert(noBuilding.building == -1);
}

void checkKarmicBattles()
{
	namespace karma = era_bridge::karmic_battles;
	assert(karma::formation(runtimeInput(0)).stacks == 0);
	assert(karma::formation(runtimeInput(3)).stacks == 6);
	assert(karma::formation(runtimeInput(4)).multiplier == 2);
	assert(karma::formation(runtimeInput(7)).multiplier == 4);
	assert(karma::formation(runtimeInput(8)).center == 73);
	assert(karma::aiExperience(runtimeInput(25)) == 900);
	assert(karma::randomUpgrade(runtimeInput(2)));
	assert(!karma::randomUpgrade(runtimeInput(60)));
	assert(karma::randomUpgrade(runtimeInput(70)));
	assert(karma::randomStackSeed(runtimeInput(10'000'000), 39, 34, 1) == 88);
}

void checkPiercingShot()
{
	namespace shot = era_bridge::piercing_shot;
	assert(shot::defense(runtimeInput(20), false) == 18);
	assert(shot::defense(runtimeInput(20), true) == 13);
	assert(shot::defense(runtimeInput(2), true) == 0);
	assert(shot::behind(runtimeInput(41), 47) == 48);
	assert(shot::behind(runtimeInput(90), 90) == 90);
	assert(shot::behind(runtimeInput(137), 100) == 83);
	assert(shot::secondaryDamage(runtimeInput(10), 5, 5, 0, {.bless = 0, .curse = 0, .airShield = 0}) == 21);
	assert(shot::secondaryDamage(runtimeInput(10), 5, 5, 0, {.bless = 0, .curse = 0, .airShield = 2}) == 7);
	assert(shot::secondaryDamage(runtimeInput(100), 5, 6, 0, {.bless = 0, .curse = 0, .airShield = 0}) == 205);
	assert(shot::secondaryDamage(runtimeInput(10), 5, 5, 0, {.bless = 2, .curse = 0, .airShield = 0}) == 28);
	assert(shot::secondaryDamage(runtimeInput(10), 5, 5, 0, {.bless = 0, .curse = 2, .airShield = 0}) == 7);
}

void checkRemoteSorcery()
{
	using era_compat::sorcery_remote::reachable;
	using era_compat::sorcery_remote::warehouseAnimation;
	assert(warehouseAnimation(runtimeInput("MITHRIL/AVWRHSMT")));
	assert(warehouseAnimation(runtimeInput("AVWRHSOR")));
	assert(warehouseAnimation(runtimeInput("SPRITES\\AVWRHSGL")));
	assert(!warehouseAnimation(runtimeInput("MITHRIL/AVWRHSMTEXTRA")));
	assert(reachable({.x = runtimeInput(0), .y = 0, .floor = 0}, {.x = 7, .y = 0, .floor = 0}, 1, 3));
	assert(!reachable({.x = runtimeInput(0), .y = 0, .floor = 0}, {.x = 8, .y = 0, .floor = 0}, 1, 3));
	assert(reachable({.x = runtimeInput(0), .y = 0, .floor = 0}, {.x = 8, .y = 0, .floor = 0}, 5, 3));
	assert(!reachable({.x = runtimeInput(0), .y = 0, .floor = 0}, {.x = 7, .y = 0, .floor = 1}, 5, 3));
}

void checkTrainingSites()
{
	namespace school = era_bridge::training_sites;
	assert(school::primaryPrice(runtimeInput(4), false, true) == 2000);
	assert(school::primaryPrice(runtimeInput(4), true, true) == 1500);
	assert(school::primaryPrice(runtimeInput(4), true, false) == 0);
	assert(school::primaryPrice(runtimeInput(10001), false, true) == 5'000'500);
	assert(school::primaryPrice(runtimeInput(std::numeric_limits<int>::max()), true, true) == std::numeric_limits<int>::max());
	assert(school::secondaryPrice(runtimeInput(0), 8, 8) == 53000);
	assert(school::secondaryPrice(runtimeInput(2), 8, 8) == 3000);
	assert(school::selectedSpellLevel(runtimeInput(8)) == 1);
}
}

int main()
try
{
	checkBounty();
	checkEspionage();
	checkKarmicBattles();
	checkPiercingShot();
	checkRemoteSorcery();
	checkTrainingSites();
}
catch(...)
{
	return EXIT_FAILURE;
}
