#pragma once

#include <algorithm>
#include <array>
#include <cstdint>

namespace era_bridge::neutral_resources
{
using Gold = std::int64_t;
using Resources = std::array<Gold, 8>;

inline constexpr int wood = 0;
inline constexpr int mercury = 1;
inline constexpr int ore = 2;
inline constexpr int sulfur = 3;
inline constexpr int crystal = 4;
inline constexpr int gems = 5;
inline constexpr int gold = 6;
inline constexpr int mithril = 7;

template<typename Value, std::size_t count>
constexpr bool contains(const std::array<Value, count> & values, Value value)
{
	return std::ranges::find(values, value) != values.end();
}

constexpr int heroSpecialty(int originalHero)
{
	if(contains(std::array{15, 70, 52, 79, 84, 18, 47, 142, 143}, originalHero))
		return gold;
	if(originalHero == 38)
		return mercury;
	if(originalHero == 111)
		return gems;
	if(originalHero == 60)
		return sulfur;
	return originalHero == 94 ? crystal : -1;
}

constexpr int creatureSpecialty(int creature)
{
	if(contains(std::array{52, 53, 130, 131, 158}, creature))
		return mercury;
	if(contains(std::array{82, 83, 135, 155}, creature))
		return sulfur;
	if(creature == 133)
		return crystal;
	if(contains(std::array{117, 151}, creature))
		return gems;
	if(contains(std::array{34, 35, 36, 37, 120, 121, 134, 136, 193}, creature))
		return mithril;
	return -1;
}

constexpr Gold ordinaryAmount(Gold recruitmentValue, bool favored)
{
	struct Step
	{
		int threshold;
		int divisor;
		int offset;
	};
	constexpr std::array steps{
		Step{.threshold = 5,   .divisor = 4000,   .offset = 4  },
		Step{.threshold = 9,   .divisor = 8000,   .offset = 7  },
		Step{.threshold = 15,  .divisor = 16000,  .offset = 11 },
		Step{.threshold = 20,  .divisor = 32000,  .offset = 16 },
		Step{.threshold = 30,  .divisor = 64000,  .offset = 23 },
		Step{.threshold = 50,  .divisor = 128000, .offset = 37 },
		Step{.threshold = 100, .divisor = 256000, .offset = 69 },
		Step{.threshold = 200, .divisor = 512000, .offset = 135},
	};
	auto result = recruitmentValue / 1000;
	for(const auto & step : steps)
		if(result >= step.threshold)
			result = recruitmentValue / step.divisor + step.offset;
	return std::min<Gold>(250, favored ? result * 2 + 1 : result);
}

constexpr int goldDivisor(int creature, int specialty, int selection)
{
	if(creature == 116)
		return 10;
	if(selection == 0)
		return 18;
	if(contains(std::array{26, 27, 68, 69, 82, 83, 132, 133, 134, 135, 151, 154, 155, 196}, creature))
		return 12;
	if(creature == 16 || creature == 17 || specialty == gold)
		return 18;
	return 24;
}

struct Encounter
{
	Gold recruitmentValue;
	int creature;
	int hero;
	bool fled;
	bool mithrilEnabled;
};

template<typename Draw>
int rollDistribution(Gold value, bool prefersHero, Draw & draw)
{
	int selection = draw(0, 4);
	if(value < 4000)
		selection = draw(0, 3);
	if(value < 2000)
		selection = draw(0, 2);
	return prefersHero ? 3 : selection;
}

constexpr int distributionForCreature(int creature, int selection)
{
	if(creature == 116)
		return 0;
	if(creature == 22 || creature == 23)
		return 1;
	if(creature == 32 || creature == 33)
		return 2;
	if(creatureSpecialty(creature) >= 0)
		return 3;
	return selection;
}

struct HeroPreference
{
	int specialty;
	bool selected;
};

template<typename Draw>
int preciousResource(const Encounter & encounter, Draw & draw)
{
	int resource = draw(1, encounter.mithrilEnabled ? 5 : 4);
	if(encounter.recruitmentValue < 10000)
		resource = draw(1, 4);
	if(resource >= ore)
		++resource;
	if(resource >= gold)
		++resource;
	return resource;
}

template<typename Draw>
void addPrecious(Resources & rewards, const Encounter & encounter, Gold amount, HeroPreference hero, Draw & draw)
{
	const int rolled = preciousResource(encounter, draw);
	const int preferred = creatureSpecialty(encounter.creature);
	const bool prefersPrecious = preferred > 0 && preferred < gold;
	int resource = prefersPrecious ? preferred : hero.selected ? hero.specialty : rolled;
	auto quantity = prefersPrecious ? amount + 1 : amount / 2;
	if(resource == hero.specialty)
		quantity += quantity / 5 + 1;
	if(encounter.mithrilEnabled && preferred == mithril)
		resource = mithril;
	if(resource == mithril)
		quantity = preferred == mithril ? amount / 8 + 1 : amount / 10;
	if(resource >= 0 && quantity > 0)
		rewards.at(static_cast<std::size_t>(resource)) = quantity;
}

inline void addOrdinary(Resources & rewards, int selection, int ordinaryResource, Gold amount)
{
	if(selection == 1 || selection == 2 || selection == 4)
	{
		const auto resource = selection == 4 ? ordinaryResource : selection;
		rewards.at(resource == 1 ? wood : ore) = selection == 4 ? amount / 2 : amount;
	}
}

template<typename Draw>
Resources treasure(Encounter encounter, Draw draw)
{
	if(encounter.fled)
		encounter.recruitmentValue /= 2;
	const int specialty = heroSpecialty(encounter.hero);
	const bool prefersHero = specialty >= 0 && specialty < gold && draw(1, 10) >= 4;
	const int rolled = rollDistribution(encounter.recruitmentValue, prefersHero, draw);
	const int ordinaryResource = rolled == 4 ? draw(1, 2) : 0;
	const int selection = distributionForCreature(encounter.creature, rolled);
	const auto amount = ordinaryAmount(encounter.recruitmentValue, contains(std::array{22, 23, 32, 33}, encounter.creature));
	Resources rewards{};
	rewards.at(gold) = encounter.recruitmentValue / goldDivisor(encounter.creature, specialty, rolled);
	addOrdinary(rewards, selection, ordinaryResource, amount);
	if(selection >= 3)
		addPrecious(rewards, encounter, selection == 4 ? amount / 2 : amount, {.specialty = specialty, .selected = selection == 3 && prefersHero}, draw);
	return rewards.at(gold) < 1 ? Resources{} : rewards;
}

constexpr int afterGathering(int movement)
{
	return std::max(0, movement - 500);
}
}
