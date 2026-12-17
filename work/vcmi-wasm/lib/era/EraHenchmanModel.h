#pragma once
#include "../IGameSettings.h"
#include "../StartInfo.h"
#include "../callback/IGameInfoCallback.h"
#include "../entities/artifact/ArtifactUtils.h"
#include "../entities/artifact/CArtifactFittingSet.h"
#include "../gameState/CGameState.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapping/CMap.h"
#include "EraHenchmanBannerRules.h"
#include "EraHenchmanConfiguration.h"
#include "EraHenchmanRules.h"
#include "EraSourceCreatureLevels.h"
#include "EraWogOptions.h"

namespace era_compat::henchmen
{
inline bool enabled(const IGameInfoCallback & cb)
{
	const auto & saved = cb.gameState().getMap().eraGameplayState["henchmen"];
	if(saved["enabled"].isBool())
		return saved["enabled"].Bool();
	bool evidence = saved["settings"].isStruct();
	if(!evidence && cb.getDate(Date::DAY) > 0)
		for(const auto id : cb.gameState().getMap().getHeroesOnMap())
			if(const auto * hero = cb.getHero(id); hero && hero->henchman.stack)
			{
				evidence = true;
				break;
			}
	const auto * start = cb.getStartInfo();
	const bool installed = cb.getSettings().getBoolean(EGameSettings::MODULE_HENCHMEN);
	const bool configured = start && !start->campState ? era_bridge::wogOptionEnabled(cb, era_bridge::WogOption::Henchmen, installed) : installed;
	return era_bridge::henchmen::frozenEnabled(cb.getDate(Date::DAY) == 0, configured, -1, evidence);
}
inline HenchmanSettings settings(const IGameInfoCallback & cb)
{
	return settingsFromJson(cb.gameState().getMap().eraGameplayState["henchmen"]["settings"]);
}
inline int bannerStyle(const CGHeroInstance & hero)
{
	return hero.henchman.revision == 0 && hero.henchman.banner < 0 ? static_cast<int>(era_bridge::henchmen::initialBanner(settings(*hero.cb)))
																   : hero.henchman.banner;
}
inline ArtifactID bannerArtifact()
{
	return ArtifactID(ArtifactID::decode("wake-of-gods.stackartifacts:warlordsBannerHealth"));
}
inline bool hasHeldBanner(const CGHeroInstance & hero)
{
	const auto id = bannerArtifact();
	const auto * held = hero.getArt(ArtifactPosition::TRANSITION_POS);
	return id.hasValue() && held && held->getTypeId() == id && !hero.getSourceSlotLocks().count(ArtifactPosition::TRANSITION_POS);
}
inline ArtifactPosition availableBanner(const CGHeroInstance & hero)
{
	const auto id = bannerArtifact();
	if(!id.hasValue())
		return ArtifactPosition::PRE_FIRST;
	for(size_t i = 0; i < hero.artifactsInBackpack.size(); ++i)
	{
		const auto position = ArtifactPosition::BACKPACK_START + static_cast<int>(i);
		const auto * artifact = hero.getArt(position);
		if(artifact && artifact->getTypeId() == id && !hero.getSourceSlotLocks().count(position))
			return position;
	}
	return ArtifactPosition::PRE_FIRST;
}
inline bool emissary(const Creature & creature)
{
	const auto key = creature.getJsonKey();
	return key == "wake-of-gods.messengersandemissaries:emissaryOfWar" || key == "wake-of-gods.messengersandemissaries:emissaryOfPeace"
		|| key == "wake-of-gods.messengersandemissaries:emissaryOfMana" || key == "wake-of-gods.messengersandemissaries:emissaryOfLore";
}
inline std::vector<era_bridge::henchmen::Candidate> candidates(const CGHeroInstance & hero)
{
	std::vector<era_bridge::henchmen::Candidate> result(7);
	for(const auto & [slot, stack] : hero.Slots())
	{
		if(!slot.validSlot())
			continue;
		const auto * creature = stack->getType();
		const auto sourceId = era_bridge::sourceCreatureIdForLevel(creature->getJsonKey());
		result[slot.getNum()] = {
			stack->getId().getNum(),
			static_cast<int32_t>(stack->getCount()),
			creature->getBaseShots(),
			creature->getFightValue(),
			emissary(*creature),
			sourceId ? era_bridge::henchmen::sourceAiCreatureValid(*sourceId) : !emissary(*creature)
		};
	}
	return result;
}
inline era_bridge::henchmen::Progress progress(const CGHeroInstance & hero, int day)
{
	const auto * creature = hero.henchman.stack->getType();
	const auto settings = henchmen::settings(*hero.cb);
	return era_bridge::henchmen::progress(
		hero.henchman.experience,
		hero.level,
		std::max(1, day),
		era_bridge::henchmen::levelRate(creature->getFightValue(), creature->getAIValue(), settings),
		settings
	);
}
// Return the last unit's equipment before its army stack is removed. Plan all
// moves first so a full hero backpack cannot consume a unit or lose an artifact.
inline std::optional<std::vector<std::pair<ArtifactPosition, ArtifactPosition>>> equipmentReturn(const CGHeroInstance & hero, const CStackInstance & chosen)
{
	std::vector<std::pair<ArtifactPosition, ArtifactPosition>> result;
	CArtifactFittingSet fitting(hero);
	const auto plan = [&](ArtifactPosition source, const ArtSlotInfo & info)
	{
		if(info.locked)
			return true;
		const auto * artifact = info.getArt();
		if(!artifact)
			return true;
		const auto destination = ArtifactUtils::getArtBackpackPosition(&fitting, artifact->getTypeId());
		if(destination == ArtifactPosition::PRE_FIRST)
			return false;
		fitting.putArtifact(destination, artifact);
		result.emplace_back(source, destination);
		return true;
	};
	for(const auto & [position, info] : chosen.artifactsWorn)
		if(!plan(position, info))
			return std::nullopt;
	for(size_t i = chosen.artifactsInBackpack.size(); i > 0; --i)
		if(!plan(ArtifactPosition::BACKPACK_START + i - 1, chosen.artifactsInBackpack[i - 1]))
			return std::nullopt;
	return result;
}
inline bool canSelect(const CGHeroInstance & hero, int slot)
{
	const SlotID index(slot);
	if(!index.validSlot() || !hero.hasStackAtSlot(index))
		return false;
	const auto & chosen = hero.getStack(index);
	if(chosen.getCount() < 1 || emissary(*chosen.getType()))
		return false;
	const auto rules = settings(*hero.cb);
	if(!era_bridge::henchmen::eligible(candidates(hero), false, rules.returnToArmy && hero.henchman.stack && hero.henchman.alive))
		return false;
	if(chosen.getCount() == 1 && !equipmentReturn(hero, chosen))
		return false;
	return !(
		rules.returnToArmy && hero.henchman.stack && hero.henchman.alive && chosen.getCount() > 1 && !hero.getSlotFor(hero.henchman.stack->getId()).validSlot()
	);
}
inline era_bridge::henchmen::Stats stats(const CGHeroInstance & hero, int day)
{
	const auto * creature = hero.henchman.stack->getType();
	const auto rate = era_bridge::henchmen::levelRate(creature->getFightValue(), creature->getAIValue(), settings(*hero.cb));
	return era_bridge::henchmen::additionalStats(
		{creature->getAttack(false),
		 creature->getDefense(false),
		 creature->getMinDamage(false),
		 creature->getMaxDamage(false),
		 static_cast<int32_t>(creature->getMaxHealth()),
		 creature->getInitiative()},
		progress(hero, day).experience,
		rate
	);
}
}
