#include "era/EraAdvancedClassesProgression.h"
#include "era/EraSpellTrainingRules.h"

#include <cassert>

using namespace era_compat::advanced_classes;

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
