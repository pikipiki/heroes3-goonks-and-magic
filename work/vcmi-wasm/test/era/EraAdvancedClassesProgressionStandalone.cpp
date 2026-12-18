#include "era/EraAdvancedClassesProgression.h"
#include "era/EraAdvancedCommanderClassRules.h"
#include "era/EraAdvancedCriticalRules.h"
#include "era/EraMapRuleSelection.h"
#include "era/EraSpellTrainingRules.h"

#include <cassert>
#include <ranges>
#include <span>
#include <tuple>

using namespace era_compat::advanced_classes;

void testCommanderRoles()
{
	using namespace era_compat::advanced_commander;
	constexpr std::array roles{Role::Fighter, Role::Scout, Role::Caster, Role::Ancient, Role::None};
	constexpr std::array limits{47, 47, 47, 9999, 47};
	for(std::size_t index = 0; index < roles.size(); ++index)
	{
		const auto maximum = killLimit(roles[index], 10);
		assert(maximum == limits[index]);
		const auto modifier = factor(maximum, Scale::HalfKills);
		assert(modifier.base == maximum && modifier.scale == Scale::HalfKills);
	}
	assert(mastered(Role::Fighter, 10, 24));
	assert(!mastered(Role::Ancient, 80, 100));
	assert(profile(Role::None) == nullptr);
}

void testCommanderRoleModifiers()
{
	using namespace era_compat::advanced_commander;
	const auto sample = [](Role role, std::size_t attribute)
	{
		return value(profile(role)->percent.at(attribute), 10, 20, 3);
	};
	const std::array<std::tuple<Role, std::size_t, int>, 10> cases{
		{
         {Role::Fighter, 0, 100},
         {Role::Fighter, 2, 135},
         {Role::Ranger, 0, 130},
         {Role::Defender, 3, 115},
         {Role::Retaliator, 3, 114},
         {Role::Supporter, 6, 140},
         {Role::Caster, 5, 169},
         {Role::Archmage, 5, 169},
         {Role::FireMage, 5, 150},
         {Role::Ancient, 0, 103},
		 }
	};
	for(const auto & [role, attribute, expected] : cases)
		assert(sample(role, attribute) == expected);
}

void testMapRuleModes()
{
	using namespace era_compat::map_rule_selection;
	Flags selected{};
	Flags eligible{};
	selected[0] = selected[1] = selected[20] = true;
	eligible[0] = eligible[1] = eligible[2] = true;
	constexpr std::array modes{Mode::SelectedRules, Mode::RandomRules, Mode::RandomFromSelection, Mode::Disabled};
	constexpr std::array<std::array<bool, 3>, 4> expected{
		{
         {true, true, false},
         {false, true, true},
         {true, true, false},
         {false, false, false},
		 }
	};
	for(std::size_t index = 0; index < modes.size(); ++index)
	{
		const auto chosen = select(
			modes[index],
			selected,
			eligible,
			[](std::size_t count)
			{
				return count - 1;
			}
		);
		assert(std::ranges::equal(chosen | std::views::take(3), expected[index]));
		assert(
			std::ranges::none_of(
				chosen | std::views::drop(3),
				[](bool enabled)
				{
					return enabled;
				}
			)
		);
	}
}

void testArtifactSpellBonuses()
{
	using namespace era_compat::advanced_artifacts;
	constexpr std::array ring{76, 77, 78, 139};
	constexpr std::array lightning{106};
	constexpr std::span<const int> orbSpan{elementalUnity};
	const std::array<std::tuple<std::span<const int>, int, int, int>, 7> damageCases{
		{
         {orbSpan.first(3), 15, 10, 0},
         {orbSpan, 15, 25, 0},
         {dragon, 15, 20, 0},
         {ring, 15, 0, 25},
         {lightning, 17, 0, 25},
         {lightning, 19, 0, 20},
         {lightning, 15, 0, 0},
		 }
	};
	for(const auto & [artifacts, spell, setDamage, itemDamage] : damageCases)
	{
		const auto equipped = [artifacts](int artifact)
		{
			return std::ranges::find(artifacts, artifact) != artifacts.end();
		};
		assert(spellSetDamage(spell, equipped) == setDamage);
		assert(spellArtifactDamage(spell, equipped) == itemDamage);
	}
}

void testArtifactPrimaryBonuses()
{
	using namespace era_compat::advanced_artifacts;
	constexpr std::span<const int> dragonPieces(dragon);
	const std::array<std::pair<std::span<const int>, PrimaryBonus>, 5> statCases{
		{
         {dragonPieces.first(2), {0, 0, 0, 0}},
         {dragonPieces.first(3), {0, 0, 3, 3}},
         {dragonPieces, {7, 7, 7, 7}},
         {priestOfDarkness, {8, 6, 9, 9}},
         {wizardsKnowledge, {0, 0, 8, 3}},
		 }
	};
	for(const auto & [pieces, expected] : statCases)
		assert(
			primary(
				[pieces](int artifact)
				{
					return std::ranges::find(pieces, artifact) != pieces.end();
				}
			)
			== expected
		);
}

void testCriticalArtifactThresholds()
{
	using namespace era_compat::advanced_critical;
	using namespace era_compat::advanced_artifacts;
	constexpr std::array axe{7};
	constexpr std::span<const int> dragonSpan{dragon};
	const std::array<std::tuple<std::span<const int>, int, int, int>, 4> criticalCases{
		{
         {dragonSpan.first(4), 5, 5, 0},
         {dragonSpan.first(5), 5, 5, 20},
         {wizardsKnowledge, 20, 0, 0},
         {axe, 0, 5, 0},
		 }
	};
	for(const auto & [artifacts, magical, physical, damage] : criticalCases)
	{
		const auto equipped = [artifacts](int artifact)
		{
			return std::ranges::find(artifacts, artifact) != artifacts.end();
		};
		const auto magicResult = spellArtifacts(equipped);
		const auto meleeResult = physicalArtifacts(equipped);
		assert(magicResult.chance == magical);
		assert(meleeResult.chance == physical);
		assert(magicResult.damage == damage);
		assert(meleeResult.damage == damage);
	}
}

void testMasteryValues()
{
	constexpr std::array ranks{expert, master, grandmaster};
	constexpr std::array diplo{28, 32, 35};
	constexpr std::array scaling{0, 5, 7};
	constexpr std::array critical{100, 135, 145};
	constexpr std::array chest{0, 1000, 1500};
	for(std::size_t index = 0; index < ranks.size(); ++index)
	{
		const int rank = ranks[index];
		assert(numericValue(4, rank) == diplo[index]);
		assert(wisdomPower(rank) == scaling[index]);
		assert(wisdomCriticalDamage(rank) == critical[index]);
		assert(nobilityChestBonus(rank) == chest[index]);
	}
}

void testRawSpellBonuses()
{
	using namespace era_compat::spell_training;
	constexpr std::array rawCases{
		std::pair{11, 100},
		std::pair{13, 70 },
		std::pair{37, 10 },
		std::pair{38, 160},
		std::pair{39, 200},
		std::pair{66, 200},
		std::pair{67, 200},
		std::pair{68, 200},
		std::pair{69, 200},
		std::pair{53, 0  }
	};
	for(const auto & [spell, bonus] : rawCases)
		assert(rawBonus(spell, 2) == bonus);
}

void testSpellGroups()
{
	using namespace era_compat::spell_training;
	constexpr std::array sharedCases{
		std::pair{69, 66},
        std::pair{32, 30},
        std::pair{53, 53}
	};
	for(const auto & [spell, shared] : sharedCases)
		assert(sharedSpell(spell) == shared);
	constexpr std::array damageCases{
		std::pair{14, false},
        std::pair{15, true },
        std::pair{26, true },
        std::pair{27, false}
	};
	for(const auto & [spell, damage] : damageCases)
		assert(damageSpell(spell) == damage);
}

void testSpellDamageChance()
{
	using namespace era_compat::spell_training;
	constexpr std::array capCases{
		std::pair{9,  100},
        std::pair{10, 90 },
        std::pair{19, 0  }
	};
	for(const auto & [level, chance] : capCases)
		assert(damageLevelChance(10, level) == chance);
}

void testSpellMilestones()
{
	using namespace era_compat::spell_training;
	assert(castLevel(53, 3) == 0);
	assert(castLevel(53, 4) == 1);
	assert(castLevel(53, 350) == 12);
	for(int spell = 11; spell <= 70; ++spell)
	{
		const auto thresholds = milestones(spell);
		assert(std::ranges::is_sorted(thresholds));
		for(std::size_t level = 0; level < thresholds.size(); ++level)
		{
			assert(castLevel(spell, thresholds[level] - 1) == static_cast<int>(level));
			assert(castLevel(spell, thresholds[level]) == static_cast<int>(level + 1));
		}
	}
}

void testWarriorPromotions()
{
	Skills skills{};
	for(const auto index : {1, 6, 9, 10, 19, 20, 22, 23})
		skills[index] = expert;

	auto points = skillPoints(skills);
	assert(points == (Points{53, 21, 20}));
	assert(chooseClass(points, Unassigned) == Warrior);
	assert(classRank(points, Warrior) == master);
	assert(canPromote(points, Warrior, 1, expert));
	assert(!canPromote(points, Warrior, 1, master));
	assert(!canPromote(points, Warrior, 3, expert));

	for(const auto index : {1, 6, 9})
		skills[index] = master;
	points = skillPoints(skills);
	assert(points[0] == 59);
	assert(classRank(points, Warrior) == grandmaster);
	assert(canPromote(points, Warrior, 1, master));
	assert(!canPromote(points, Warrior, 1, grandmaster));
	assert(numericValue(1, master) == 65);
	assert(numericValue(1, grandmaster) == 75);
}

void testClassChoices()
{
	assert(chooseClass({35, 35, 35}, Unassigned) == Druid);
	assert(chooseClass({35, 35, 35}, Warrior) == Hunter);
	assert(chooseClass({35, 35, 0}, Mage) == BattleMage);
	assert(classRank({58, 58, 0}, BattleMage) == master);
	assert(classRank({58, 34, 0}, BattleMage) == grandmaster);
	assert(classRank({34, 34, 0}, BattleMage) == 0);
	assert(chooseClass({0, 0, 34}, Unassigned) == Unassigned);
}

void testHeroOffsets()
{
	assert(heroOffset(35) == (Points{6, -4, 0}));
	assert(heroOffset(4) == (Points{-7, 0, 7}));
	assert(heroOffset(9) == (Points{5, 0, -5}));
	assert(heroOffset(69) == (Points{2, -4, 2}));
	assert(heroOffset(107) == (Points{1, 1, 0}));
}

void testMasteryEligibility()
{
	assert(!canPromote({0, 58, 0}, Mage, rules.size(), master));
	assert(!canPromote({0, 0, 58}, Adventurer, 4, expert - 1));
	assert(canPromote({0, 0, 58}, Adventurer, 4, master));
	assert(canPromote({0, 0, 58}, Adventurer, 5, master));
	assert(canPromote({0, 58, 0}, Mage, 7, master));
	assert(numericValue(rules.size(), master) == 0);
	assert(nobilityRecruits[0][6] == 1 && nobilityRecruits[1][6] == 2);
}

int main()
{
	testCommanderRoles();
	testCommanderRoleModifiers();
	testMapRuleModes();
	testArtifactSpellBonuses();
	testArtifactPrimaryBonuses();
	testCriticalArtifactThresholds();
	testMasteryValues();
	testRawSpellBonuses();
	testSpellGroups();
	testSpellDamageChance();
	testSpellMilestones();
	testWarriorPromotions();
	testClassChoices();
	testHeroOffsets();
	testMasteryEligibility();
}
