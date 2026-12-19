#pragma once

#include "../../lib/IGameSettings.h"
#include "../../lib/entities/artifact/CArtifactInstance.h"
#include "EraTrainingSiteStock.h"

namespace era_compat::training_sites
{
enum class Lesson
{
	Primary,
	Secondary,
	Artifact,
	Spell,
	Scroll
};

struct Offer
{
	Lesson lesson;
	int item;
	int price;
	int rank = 1;
	ArtifactPosition slot = ArtifactPosition::PRE_FIRST;
	bool operator==(const Offer &) const = default;

	Component icon() const
	{
		switch(lesson)
		{
			case Lesson::Primary:
				return {ComponentType::PRIM_SKILL, PrimarySkill(item), 1};
			case Lesson::Secondary:
				return {ComponentType::SEC_SKILL, SecondarySkill(item), rank};
			case Lesson::Artifact:
				return {ComponentType::ARTIFACT, ArtifactID(item)};
			case Lesson::Spell:
				return {ComponentType::SPELL, SpellID(item)};
			case Lesson::Scroll:
				return {ComponentType::SPELL_SCROLL, SpellID(item)};
		}
		return {};
	}
};

inline int spellPrice(const CGHeroInstance & hero, SpellID spell, bool scroll)
{
	const int base = spellPrices.at(static_cast<std::size_t>(spell.getNum()));
	return base * (scroll ? 1 : 5) + (hero.hasSpellbook() ? 0 : bookPrice);
}

inline bool validSpell(const IGameInfoCallback & world, const CGHeroInstance & hero, SpellID spell, bool scroll)
{
	if(spell.getNum() < 0 || static_cast<std::size_t>(spell.getNum()) >= spellPrices.size() || hero.spellbookContainsSpell(spell))
		return false;
	const int wisdom = hero.getSecSkillLevel(SecondarySkill::WISDOM);
	return scroll ? wisdom >= 3 : world.isAllowed(spell) && spell.toSpell()->getLevel() <= 2 + wisdom;
}

inline void appendScrolls(const IGameInfoCallback & world, const CGHeroInstance & hero, std::vector<Offer> & result)
{
	std::set<SpellID> listed;
	const auto append = [&](ArtifactPosition slot)
	{
		const auto * item = hero.getArt(slot);
		if(!item || !item->isScroll())
			return;
		const auto spell = item->getScrollSpellID();
		if(validSpell(world, hero, spell, true) && listed.insert(spell).second)
			result.push_back({Lesson::Scroll, spell.getNum(), spellPrice(hero, spell, true), 1, slot});
	};
	for(const auto & worn : hero.artifactsWorn)
		append(worn.first);
	for(std::size_t index = 0; index < hero.artifactsInBackpack.size(); ++index)
		append(ArtifactPosition(ArtifactPosition::BACKPACK_START + static_cast<int>(index)));
	std::sort(
		result.begin(),
		result.end(),
		[](const Offer & first, const Offer & second)
		{
			return first.item < second.item;
		}
	);
}

inline std::vector<Offer> offers(const IGameInfoCallback & world, const CGHeroInstance & hero, bool wizardry)
{
	const auto & stock = state(world);
	const bool human = adventure_services::human(world, hero.getOwner());
	std::vector<Offer> result;
	for(const auto attribute :
		wizardry ? std::array{PrimarySkill::SPELL_POWER, PrimarySkill::KNOWLEDGE} : std::array{PrimarySkill::ATTACK, PrimarySkill::DEFENSE})
	{
		const PrimarySkill skill(attribute);
		result.push_back({Lesson::Primary, skill.getNum(), primaryPrice(hero.getBasePrimarySkillValue(skill), wizardry, human)});
	}
	const SecondarySkill skill(stock[wizardry ? "magicSkill" : "battleSkill"].Integer());
	const int rank = hero.getSecSkillLevel(skill);
	const int capacity = world.getSettings().getInteger(EGameSettings::HEROES_SKILL_PER_HERO);
	if(world.isAllowed(skill) && rank < 3)
		result.push_back({Lesson::Secondary, skill.getNum(), secondaryPrice(rank, static_cast<int>(hero.secSkills.size()), capacity), rank + 1});
	if(wizardry)
	{
		const SpellID spell(stock["spell"].Integer());
		if(validSpell(world, hero, spell, false))
			result.push_back({Lesson::Spell, spell.getNum(), spellPrice(hero, spell, false)});
		std::vector<Offer> copies;
		appendScrolls(world, hero, copies);
		result.insert(result.end(), copies.begin(), copies.end());
	}
	else if(const ArtifactID artifact(stock["artifact"].Integer()); artifact.hasValue() && world.isAllowed(artifact))
	{
		const auto * type = artifact.toArtifact();
		const auto price = type->getModScope() == "wake-of-gods.commanders" ? 15000 : static_cast<int>(type->getPrice()) * 3 / 5;
		if(type->canBePutAt(&hero, ArtifactPosition::FIRST_AVAILABLE))
			result.push_back({Lesson::Artifact, artifact.getNum(), price});
	}
	return result;
}
}
