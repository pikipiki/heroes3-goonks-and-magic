/* Per-game WoG options; no global mod or roster mutation. GPL-2.0-or-later. */
#pragma once
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <string_view>
namespace era_bridge
{
enum class WogOption : std::size_t
{
	Commanders = 0,
	StackExperience = 1,
	Replacements = 2,
	BuildTwice = 3,
	FourthUpgrades = 4,
	EighthCreatures = 5,
	MithrilEnhancements = 6,
	DailyMagicPlains = 7,
	AllDoubleAttack = 8,
	DoubleMovement = 9,
	WeeklyMineResources = 10,
	MultipleCapitols = 11,
	AllBreath = 12,
	DailyArmyGrowth = 13,
	TownGrails = 14,
	MonthlyVisits = 15,
	ExtraDwellingCreatures = 16,
	GroundedFliers = 17,
	InvertedCreatureSpeeds = 18,
	MithrilWeeklySites = 19,
	MithrilResourceReplacement = 20,
	MithrilDisplay = 21,
	TownsWithoutForts = 22,
	PreserveAiForts = 23,
	DoubleArtifacts = 24,
	HalfCreaturePrices = 25,
	AutomaticEighthUpgrades = 26,
	ShootersBecomeMelee = 27,
	PerpetualDarkness = 28,
	ArtifactsPerLevel = 29,
	TownBanners = 30,
	RogueAmbushes = 31,
	EnhancedFirstAid = 32,
	EnhancedArtillery = 33,
	FieldCatapults = 34,
	Henchmen = 35,
	WarMachineUpgrades = 36,
	StartingHeroLevel = 37,
	LifeWithoutTowns = 38,
	PaidNeutralJoining = 39,
	LargerNeutralStacks = 40,
	NeutralStackExperience = 41,
	BattleExtender = 42,
	UniversalCreatureUpgrades = 43,
	CommanderSanctuary = 44,
	LoanBank = 45,
	CastleUpgrades = 46,
	FirstAidMagic = 47,
	Warfare = 48,
	WarMachineFleets = 49,
	CommanderHuts = 50,
	EnhancedCommanders = 51,
	CommanderClassChoice = 52,
	EnhancedCommanderArtifacts = 53,
	TransformationAltar = 54,
	MysteriousDwelling = 55,
	FreelancerGuild = 56,
	EnhancedSorcery = 57,
	EnhancedArmorer = 58,
	EnhancedLearning = 59,
	EnhancedNavigation = 60,
	EnhancedPathfinding = 61,
	EnhancedEstates = 62,
	EnhancedScholar = 63,
	EnhancedLuck = 64,
	EnhancedMysticism = 65,
	EnhancedResistance = 66,
	EnhancedEagleEye = 67,
	EnhancedScouting = 68,
	MonsterWeeks = 69,
	HeroSpecializations = 70,
	AdvancedClasses = 71,
	SpellTraining = 72,
	MapRuleMode = 73,
	MonsterWeekResources = 74,
	MonsterWeekWandering = 75,
	MonsterWeekStationary = 76,
	MonsterWeekRefugees = 77,
	TrainedAi = 78,
	TeamAi = 79,
	CaptureWarMachines = 80,
	LimitedMines = 81,
	NeutralArtifacts = 82,
	NeutralResources = 83,
	MarketOfTime = 84,
	BattleAcademy = 85,
	SchoolOfWizardry = 86,
	SorceryRemoteVisits = 87,
	KarmicBattles = 88,
	PiercingShot = 89,
	Espionage = 90,
	BountyHunting = 91
};
inline constexpr std::size_t wogLegacyOptionCount = 6;
inline constexpr std::size_t wogMithrilOptionCount = 7;
inline constexpr std::size_t wogMapRuleOptionCount = 13;
inline constexpr std::size_t wogArmyGrowthOptionCount = 14;
inline constexpr std::size_t wogTownGrailsOptionCount = 15;
inline constexpr std::size_t wogMonthlyVisitsOptionCount = 16;
inline constexpr std::size_t wogExtraDwellingOptionCount = 17;
inline constexpr std::size_t wogGroundedFliersOptionCount = 18;
inline constexpr std::size_t wogInvertedSpeedsOptionCount = 19;
inline constexpr std::size_t wogWeeklyMithrilOptionCount = 20;
inline constexpr std::size_t wogReplacementMithrilOptionCount = 21;
inline constexpr std::size_t wogDisplayMithrilOptionCount = 22;
inline constexpr std::size_t wogFortlessOptionCount = 24;
inline constexpr std::size_t wogDoubleArtifactsOptionCount = 25;
inline constexpr std::size_t wogHalfPricesOptionCount = 26;
inline constexpr std::size_t wogEighthUpgradesOptionCount = 27;
inline constexpr std::size_t wogNoShootingOptionCount = 28;
inline constexpr std::size_t wogDarknessOptionCount = 29;
inline constexpr std::size_t wogLevelArtifactsOptionCount = 30;
inline constexpr std::size_t wogTownBannersOptionCount = 31;
inline constexpr std::size_t wogRogueAmbushOptionCount = 32;
inline constexpr std::size_t wogWarMachineSkillsOptionCount = 35;
inline constexpr std::size_t wogHenchmenOptionCount = 36;
inline constexpr std::size_t wogWarMachineUpgradesOptionCount = 37;
inline constexpr std::size_t wogAdventureRuleOptionCount = 44;
inline constexpr std::size_t wogCommanderSanctuaryOptionCount = 45;
inline constexpr std::size_t wogLoanBankOptionCount = 46;
inline constexpr std::size_t wogCastleUpgradesOptionCount = 47;
inline constexpr std::size_t wogFirstAidMagicOptionCount = 48;
inline constexpr std::size_t wogWarfareOptionCount = 49;
inline constexpr std::size_t wogWarMachineFleetsOptionCount = 50;
inline constexpr std::size_t wogCommanderHutsOptionCount = 51;
inline constexpr std::size_t wogEnhancedCommandersOptionCount = 52;
inline constexpr std::size_t wogCommanderClassChoiceOptionCount = 53;
inline constexpr std::size_t wogCommanderArtifactsOptionCount = 54;
inline constexpr std::size_t wogAdventureServicesOptionCount = 57;
inline constexpr std::size_t wogSecondaryStatsOptionCount = 60;
inline constexpr std::size_t wogSecondaryEffectsOptionCount = 69;
inline constexpr std::size_t wogMonsterWeeksOptionCount = 70;
inline constexpr std::size_t wogAdvancedClassesOptionCount = 72;
inline constexpr std::size_t wogSpellTrainingOptionCount = 73;
inline constexpr std::size_t wogMapRuleModeOptionCount = 78;
inline constexpr std::size_t wogOptionCount = 92;
inline std::array<int8_t, wogOptionCount> defaultWogChoices()
{
	std::array<int8_t, wogOptionCount> result;
	result.fill(-1);
	return result;
}
inline constexpr bool validWogChoice(int value)
{
	return value >= -1 && value <= 1;
}
inline constexpr bool validWogChoice(std::size_t index, int value)
{
	return index == static_cast<std::size_t>(WogOption::MapRuleMode) ? value >= -1 && value <= 5 : validWogChoice(value);
}
inline constexpr bool resolveWogChoice(int value, bool inherited)
{
	return value < 0 ? inherited : value == 1;
}
template<typename Callback>
bool wogOptionEnabled(const Callback & callback, WogOption option, bool inherited)
{
	const auto * start = callback.getStartInfo();
	return !start ? inherited : resolveWogChoice(start->extraOptionsInfo.wogOptions[static_cast<std::size_t>(option)], inherited);
}
inline constexpr std::array<std::string_view, 9> wogTownFactions{
	{"core:castle", "core:rampart", "core:tower", "core:inferno", "core:necropolis", "core:dungeon", "core:stronghold", "core:fortress", "core:conflux"}
};
inline bool sourceWogTown(std::string_view faction)
{
	return std::find(wogTownFactions.begin(), wogTownFactions.end(), faction) != wogTownFactions.end();
}
inline constexpr std::array<std::string_view, 9> wogFourthCreatures{
	{"tum-era:cherub",
	 "tum-era:gemDragon", "tum-era:guardianOfZeus",
	 "tum-era:antichrist", "tum-era:redBonesDragon",
	 "tum-era:chasmDragon", "tum-era:ancestralBehemoth",
	 "tum-era:nightmareHydra", "tum-era:divinePhoenix"}
};
inline constexpr std::array<std::array<std::string_view, 2>, 9> wogEighthCreatures{
	{{{"tum-era:eraCreature269", "tum-era:eraCreature278"}},
	 {{"tum-era:eraCreature349", "tum-era:eraCreature350"}},
	 {{"tum-era:eraCreature271", "tum-era:eraCreature280"}},
	 {{"tum-era:eraCreature337", "tum-era:eraCreature338"}},
	 {{"tum-era:eraCreature331", "tum-era:eraCreature332"}},
	 {{"tum-era:eraCreature351", "tum-era:eraCreature352"}},
	 {{"tum-era:eraCreature275", "tum-era:eraCreature283"}},
	 {{"tum-era:eraCreature353", "tum-era:eraCreature354"}},
	 {{"tum-era:eraCreature355", "tum-era:eraCreature356"}}}
};
// Limit removal to the exact source family's owned identities, and retain row
// positions/stock amounts (notably Dungeon's independent Portal reserve at8).
inline bool wogTownRecruitAllowed(std::string_view faction, std::size_t tier, std::string_view creature, bool fourth, bool eighth)
{
	const auto it = std::find(wogTownFactions.begin(), wogTownFactions.end(), faction);
	if(it == wogTownFactions.end())
		return true;
	const auto index = static_cast<std::size_t>(it - wogTownFactions.begin());
	if(!fourth && tier == 6 && creature == wogFourthCreatures[index])
		return false;
	if(!eighth && tier == 7 && (creature == wogEighthCreatures[index][0] || creature == wogEighthCreatures[index][1]))
		return false;
	return true;
}
template<typename Rows, typename Key>
void filterWogTownStock(Rows & rows, std::string_view faction, bool fourth, bool eighth, Key key)
{
	if((fourth && eighth) || !sourceWogTown(faction))
		return;
	for(std::size_t tier = 6; tier < rows.size() && tier <= 7; ++tier)
	{
		auto & variants = rows[tier].second;
		variants.erase(
			std::remove_if(
				variants.begin(),
				variants.end(),
				[&](const auto & creature)
				{
					return !wogTownRecruitAllowed(faction, tier, key(creature), fourth, eighth);
				}
			),
			variants.end()
		);
	}
}
}
