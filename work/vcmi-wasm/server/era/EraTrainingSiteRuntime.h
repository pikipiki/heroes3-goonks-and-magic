#pragma once

#include "../../lib/mapObjectConstructors/AObjectTypeHandler.h"
#include "../../lib/networkPacks/ArtifactLocation.h"
#include "EraAdvancedClassesRuntime.h"
#include "EraFreelancerDialogs.h"
#include "EraTrainingSiteOffers.h"

namespace era_compat::training_sites
{
inline bool enact(CGameHandler & handler, const CGHeroInstance & hero, const Offer & offer)
{
	switch(offer.lesson)
	{
		case Lesson::Primary:
			handler.changePrimSkill(&hero, PrimarySkill(offer.item), 1, ChangeValueMode::RELATIVE);
			return true;
		case Lesson::Secondary:
			handler.changeSecSkill(&hero, SecondarySkill(offer.item), 1, ChangeValueMode::RELATIVE);
			advanced_classes::updateClass(handler, hero);
			return true;
		case Lesson::Artifact:
			return handler.giveHeroNewArtifact(&hero, ArtifactID(offer.item), ArtifactPosition::FIRST_AVAILABLE);
		case Lesson::Spell:
		case Lesson::Scroll:
			if(!hero.hasSpellbook() && !handler.giveHeroNewArtifact(&hero, ArtifactID::SPELLBOOK, ArtifactPosition::SPELLBOOK))
				return false;
			if(offer.lesson == Lesson::Scroll)
				handler.removeArtifact(ArtifactLocation(hero.id, offer.slot));
			handler.changeSpells(&hero, true, {SpellID(offer.item)});
			return true;
	}
	return false;
}

inline void buy(CGameHandler & handler, ObjectInstanceID heroId, PlayerColor owner, bool wizardry, int day, const Offer & submitted)
{
	const auto & world = handler.gameInfo();
	const auto * hero = world.getHero(heroId);
	if(!hero || hero->getOwner() != owner || world.getDate(Date::DAY) != day || !enabled(world, wizardry) || used(world, *hero, wizardry))
		return;

	const auto available = offers(world, *hero, wizardry);
	const auto match = std::find(available.begin(), available.end(), submitted);
	if(match == available.end())
		return;
	if(world.getResource(owner, EGameResID::GOLD) < match->price)
	{
		adventure_services::notice(handler, owner, "tum-era.trainingSites.gold");
		return;
	}
	if(!enact(handler, *hero, *match))
		return;
	if(match->price > 0)
		handler.giveResource(owner, EGameResID::GOLD, -match->price);
	markUsed(handler, *hero, wizardry);
}

inline void confirm(CGameHandler & handler, ObjectInstanceID heroId, PlayerColor owner, bool wizardry, int day, const Offer & offer)
{
	const auto * hero = handler.gameInfo().getHero(heroId);
	if(!hero || hero->getOwner() != owner)
		return;
	BlockingDialog dialog(true, false);
	dialog.player = owner;
	const bool spell = offer.lesson == Lesson::Scroll || offer.lesson == Lesson::Spell;
	dialog.text.appendTextID(spell && !hero->hasSpellbook() ? "tum-era.trainingSites.book" : "tum-era.trainingSites.confirm");
	dialog.text.replaceNumber(offer.price);
	dialog.components.push_back(offer.icon());
	freelancers::prompt(
		handler,
		dialog,
		[&handler, heroId, owner, wizardry, day, offer](std::optional<int32_t> reply)
		{
			if(reply.value_or(0) == 1)
				buy(handler, heroId, owner, wizardry, day, offer);
		}
	);
}

inline void chooseAi(CGameHandler & handler, const CGHeroInstance & hero, bool wizardry, int day, const std::vector<Offer> & available)
{
	const auto target = handler.getRandomGenerator().nextInt(0, wizardry ? 4 : 3);
	auto chosen = available.end();
	if(target < 2)
		chosen = available.begin() + target;
	else
	{
		const auto lesson = wizardry ? (target == 2   ? Lesson::Spell
										: target == 3 ? Lesson::Secondary
													  : Lesson::Scroll)
									 : (target == 2 ? Lesson::Secondary : Lesson::Artifact);
		chosen = std::find_if(
			available.begin(),
			available.end(),
			[lesson](const Offer & offer)
			{
				return offer.lesson == lesson;
			}
		);
	}
	if(chosen != available.end())
		buy(handler, hero.id, hero.getOwner(), wizardry, day, *chosen);
}

inline void choose(CGameHandler & handler, const CGHeroInstance & hero, bool wizardry)
{
	const auto & world = handler.gameInfo();
	const auto owner = hero.getOwner();
	const int day = world.getDate(Date::DAY);
	newDay(handler);
	if(used(world, hero, wizardry))
	{
		adventure_services::notice(handler, owner, "tum-era.trainingSites.used");
		return;
	}
	const auto available = offers(world, hero, wizardry);
	if(!adventure_services::human(world, owner))
	{
		chooseAi(handler, hero, wizardry, day, available);
		return;
	}
	BlockingDialog dialog(true, true);
	dialog.player = owner;
	dialog.text.appendTextID(wizardry ? "tum-era.trainingSites.wizardry" : "tum-era.trainingSites.academy");
	for(const auto & offer : available)
		dialog.components.push_back(offer.icon());
	freelancers::prompt(
		handler,
		dialog,
		[&handler, heroId = hero.id, owner, wizardry, day, available](std::optional<int32_t> reply)
		{
			const auto answer = reply.value_or(0);
			if(answer > 0 && static_cast<std::size_t>(answer) <= available.size())
				confirm(handler, heroId, owner, wizardry, day, available[answer - 1]);
		}
	);
}

inline bool visit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	const auto & world = handler.gameInfo();
	const auto key = object.getObjectHandler()->getJsonKey();
	const bool wizardry = key == "wake-of-gods.mapdecorations:ztower1";
	const bool academy = key == "wake-of-gods.mapdecorations:zobj026";
	if((!wizardry && !academy) || !enabled(world, wizardry))
		return false;
	choose(handler, hero, wizardry);
	return true;
}
}
