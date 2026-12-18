#pragma once

#include "../lib/entities/artifact/CArtifact.h"
#include "../lib/era/EraAdvancedCombatModifiers.h"
#include "../lib/era/EraAdvancedCommanderClassState.h"
#include <span>

VCMI_LIB_NAMESPACE_BEGIN

namespace mobile_advanced_classes
{
inline void effect(JsonNode & effects, const char * key, int64_t amount)
{
	if(amount == 0)
		return;
	JsonNode entry;
	entry["key"].String() = key;
	entry["amount"].Integer() = amount;
	effects.Vector().push_back(std::move(entry));
}

inline void stats(JsonNode & effects, const era_compat::advanced_artifacts::PrimaryBonus & bonus)
{
	constexpr std::array keys{"attack", "defense", "power", "knowledge"};
	for(std::size_t index = 0; index < keys.size(); ++index)
		effect(effects, keys[index], bonus[index]);
}

struct Pieces
{
	std::vector<ArtifactID> members;
	int equipped = 0;
	int unlocked = 0;
	bool carried = false;
};

template<typename Catalog, typename Resolve>
Pieces pieces(const CGHeroInstance & hero, const Catalog & catalog, const Resolve & resolve, JsonNode & result)
{
	Pieces details;
	for(const auto sourceId : catalog)
	{
		const auto artifact = resolve(sourceId);
		if(!artifact.hasValue())
			continue;
		const bool worn = hero.hasArt(artifact, true, false);
		const bool combined = hero.getArtPos(artifact, true, true) != ArtifactPosition::PRE_FIRST;
		const bool held = hero.hasArt(artifact, false, false);
		details.members.push_back(artifact);
		details.carried |= combined || held;
		details.equipped += combined;
		details.unlocked += worn;
		JsonNode item;
		item["name"].String() = artifact.toArtifact()->getNameTranslated();
		item["equipped"].Bool() = combined;
		item["owned"].Bool() = combined || held;
		result.Vector().push_back(std::move(item));
	}
	return details;
}

enum class CountSource : uint8_t
{
	Equipped,
	Unlocked
};

struct SetTierEffect
{
	std::string_view set;
	const char * key;
	std::array<int, 7> amounts;
	CountSource source = CountSource::Equipped;
};

inline constexpr std::array tierEffects{
	SetTierEffect{.set = "dragon", .key = "magicCriticalChance", .amounts = {0, 0, 0, 0, 5, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "dragon", .key = "physicalCriticalChance", .amounts = {0, 0, 0, 0, 5, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "dragon", .key = "criticalDamage", .amounts = {0, 0, 0, 0, 0, 20, 20}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "light", .key = "magicCriticalChance", .amounts = {0, 0, 0, 0, 5, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "light", .key = "physicalCriticalChance", .amounts = {0, 0, 0, 0, 5, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "light", .key = "criticalDamage", .amounts = {0, 0, 0, 0, 10, 10, 10}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "light", .key = "resurrection", .amounts = {0, 0, 0, 0, 0, 50, 50}},
	SetTierEffect{.set = "light", .key = "bless", .amounts = {0, 0, 0, 0, 0, 0, 1}},
	SetTierEffect{.set = "dark", .key = "criticalDamage", .amounts = {0, 0, 0, 0, 10, 10, 10}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "dark", .key = "animateDead", .amounts = {0, 0, 0, 0, 0, 50, 50}},
	SetTierEffect{.set = "dark", .key = "curse", .amounts = {0, 0, 0, 0, 0, 0, 1}},
	SetTierEffect{.set = "alliance", .key = "magicCriticalChance", .amounts = {0, 0, 0, 0, 5, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "alliance", .key = "magicCriticalDamage", .amounts = {0, 0, 0, 0, 5, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "alliance", .key = "morale", .amounts = {0, 0, 0, 0, 0, 1, 1}},
	SetTierEffect{.set = "alliance", .key = "speed", .amounts = {0, 0, 0, 0, 0, 1, 2}},
	SetTierEffect{.set = "alliance", .key = "healthPercent", .amounts = {0, 0, 0, 0, 0, 5, 15}},
	SetTierEffect{.set = "elemental", .key = "magicCriticalDamage", .amounts = {0, 0, 10, 10, 10}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "venom", .key = "poison", .amounts = {0, 0, 0, 0, 1}},
	SetTierEffect{.set = "battleMage", .key = "health", .amounts = {0, 0, 0, 0, 0, 5}},
	SetTierEffect{.set = "pegasus", .key = "slowestSpeed", .amounts = {0, 0, 0, 5}},
	SetTierEffect{.set = "wizard", .key = "magicCriticalChance", .amounts = {0, 5, 10, 15, 20}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "wizard", .key = "extraCast", .amounts = {0, 0, 0, 50, 100}},
	SetTierEffect{.set = "champion", .key = "enemyLuck", .amounts = {0, 0, -1, -1, -1}},
	SetTierEffect{.set = "champion", .key = "enemyMorale", .amounts = {0, 0, 0, -1, -1}},
	SetTierEffect{.set = "adventurer", .key = "enemyLuck", .amounts = {0, 0, 0, -1, -1}},
	SetTierEffect{.set = "adventurer", .key = "enemyMorale", .amounts = {0, 0, -1, -1, -1}},
	SetTierEffect{.set = "adventurer", .key = "magicCriticalChance", .amounts = {0, 0, 0, 10, 10}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "adventurer", .key = "physicalCriticalChance", .amounts = {0, 0, 0, 5, 5}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "adventurer", .key = "classSets", .amounts = {0, 0, 0, 0, 1}, .source = CountSource::Unlocked},
	SetTierEffect{.set = "resistance", .key = "enemyMagicCriticalChance", .amounts = {0, -5, -10, -15}},
	SetTierEffect{.set = "resistance", .key = "enemyMagicCriticalDamage", .amounts = {0, -5, -10, -20}},
	SetTierEffect{.set = "resistance", .key = "mirrorAndProtection", .amounts = {0, 0, 0, 1}},
	SetTierEffect{.set = "archdevil", .key = "attackDamage", .amounts = {0, 0, 0, 50, 150, 150}},
	SetTierEffect{.set = "archdevil", .key = "extraAttack", .amounts = {0, 0, 0, 0, 0, 25}}
};

inline void addTierEffects(JsonNode & effects, std::string_view key, int count, int unlocked)
{
	for(const auto & tier : tierEffects)
		if(tier.set == key)
			effect(effects, tier.key, tier.amounts.at(tier.source == CountSource::Unlocked ? unlocked : count));
}

template<typename Match>
JsonNode bonuses(std::string_view key, int count, int unlocked, const Match & match)
{
	using namespace era_compat::advanced_artifacts;
	JsonNode result;
	result.Vector();
	stats(result, primary(match));
	const int standard = spellSetDamage(15, match);
	effect(result, "spellDamage", standard);
	effect(result, "fireSpellDamage", spellSetDamage(21, match) - standard);
	effect(result, "earthSpellDamage", spellSetDamage(23, match) - standard);
	effect(result, "destroyUndead", spellSetDamage(25, match) - standard);
	effect(result, "deathRipple", spellSetDamage(24, match) - spellSetDamage(23, match));
	addTierEffects(result, key, count, unlocked);
	return result;
}

template<typename Catalog>
void addSet(JsonNode & result, const CGHeroInstance & hero, const char * key, const Catalog & catalog)
{
	JsonNode entry;
	const auto detail = pieces(
		hero,
		catalog,
		[](int sourceId)
		{
			return ArtifactID(sourceId);
		},
		entry["pieces"]
	);
	if(!detail.carried)
		return;
	const auto worn = era_compat::advanced_critical::worn(hero, true);
	entry["key"].String() = key;
	entry["equipped"].Integer() = detail.equipped;
	entry["active"] = bonuses(
		key,
		detail.equipped,
		detail.unlocked,
		[&](int sourceId)
		{
			return std::ranges::find(catalog, sourceId) != catalog.end() && worn(sourceId);
		}
	);
	const auto tier = [&](int count)
	{
		return bonuses(
			key,
			count,
			detail.unlocked + count - detail.equipped,
			[&](int sourceId)
			{
				const auto available = std::span(catalog).first(static_cast<std::size_t>(count));
				return std::ranges::find(available, sourceId) != available.end();
			}
		);
	};
	for(int count = detail.equipped + 1; count <= static_cast<int>(catalog.size()); ++count)
	{
		auto next = tier(count);
		if(next == tier(count - 1))
			continue;
		entry["nextCount"].Integer() = count;
		entry["next"] = std::move(next);
		break;
	}
	result.Vector().push_back(std::move(entry));
}

inline void classSetEffects(JsonNode & effects, const JsonNode & wins, std::size_t index, int count)
{
	if(count >= 2)
		effect(effects, "commanderStats", 10);
	if(count != 3)
		return;
	stats(effects, {3, 3, 3, 3});
	if(index == 0)
	{
		effect(effects, "physicalCriticalChance", wins["warrior"].Integer() / 3);
		effect(effects, "physicalCriticalDamage", wins["warrior"].Integer() / 3);
	}
	if(index == 1)
		effect(effects, "magicCriticalChance", wins["mage"].Integer() / 2);
	if(index < 2)
		effect(effects, "victoryScaling", 1);
}

inline void addClassSets(JsonNode & result, const CGHeroInstance & hero)
{
	using namespace era_compat::advanced_critical;
	using namespace era_compat::advanced_classes;
	const auto & wins = state(*hero.cb)[heroKey(hero)]["classSetVictories"];
	constexpr std::array keys{"warrior", "mage", "adventurerClass"};
	for(std::size_t index = 0; index < keys.size(); ++index)
	{
		JsonNode entry;
		const auto detail = pieces(hero, classSets[index], classArtifact, entry["pieces"]);
		if(!detail.carried || detail.members.size() != classSets[index].size())
			continue;
		entry["key"].String() = keys[index];
		entry["equipped"].Integer() = detail.unlocked;
		classSetEffects(entry["active"], wins, index, detail.unlocked);
		if(detail.unlocked < 3)
		{
			const int threshold = detail.unlocked < 2 ? 2 : 3;
			entry["nextCount"].Integer() = threshold;
			classSetEffects(entry["next"], wins, index, threshold);
		}
		result.Vector().push_back(std::move(entry));
	}
}

inline JsonNode artifactSets(const CGHeroInstance & hero)
{
	using namespace era_compat::advanced_artifacts;
	JsonNode result;
	if(!era_compat::advanced_classes::enabled(*hero.cb))
		return result;
	addSet(result, hero, "dragon", dragon);
	addSet(result, hero, "elemental", elementalUnity);
	addSet(result, hero, "wizard", wizardsKnowledge);
	addSet(result, hero, "champion", championsHonor);
	addSet(result, hero, "adventurer", adventurersFidelity);
	addSet(result, hero, "light", priestOfLight);
	addSet(result, hero, "dark", priestOfDarkness);
	addSet(result, hero, "venom", venom);
	addSet(result, hero, "resistance", resistance);
	addSet(result, hero, "pegasus", pegasusHarness);
	addSet(result, hero, "archdevil", archdevilsSuite);
	addSet(result, hero, "alliance", angelicAlliance);
	addSet(result, hero, "battleMage", battleMageWarDress);
	addSet(result, hero, "scouting", scouting);
	addClassSets(result, hero);
	return result;
}

inline void commanderPreview(JsonNode & choice)
{
	using namespace era_compat::advanced_commander;
	for(const auto & candidate : profiles)
	{
		if(choice["label"].String() != LIBRARY->generaltexth->translate(name(candidate.role)))
			continue;
		auto & view = choice["career"];
		view["role"].Integer() = static_cast<int>(candidate.role);
		constexpr std::array keys{"attack", "defense", "damage", "health", "speed", "magic"};
		for(std::size_t index = 0; index < keys.size(); ++index)
		{
			const auto & modifier = candidate.percent[index];
			effect(view["stats"], keys[index], modifier.base - 100);
			if(modifier.scale != Scale::Fixed)
				view["growth"].Vector().emplace_back(keys[index]);
		}
		effect(view["stats"], "flatSpeed", candidate.speedOffset);
		effect(view["stats"], "resistSpell", candidate.avoidMagic);
		effect(view["stats"], "reduceMagic", candidate.reduceMagic);
		return;
	}
}
}

VCMI_LIB_NAMESPACE_END
