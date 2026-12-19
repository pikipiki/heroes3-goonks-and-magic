#pragma once

#include "../../lib/entities/artifact/CArtifact.h"
#include "../../lib/era/EraClassicWogOptions.h"
#include "../../lib/era/EraTrainingSiteRules.h"
#include "../../lib/modding/IdentifierStorage.h"
#include "../../lib/modding/ModScope.h"
#include "../../lib/spells/CSpellHandler.h"
#include "EraAdventureServicesCommon.h"
#include <vstd/RNG.h>

namespace era_compat::training_sites
{
using namespace era_bridge::training_sites;

inline bool enabled(const IGameInfoCallback & world, bool wizardry)
{
	return era_bridge::classicWogOptionEnabled(world, wizardry ? era_bridge::WogOption::SchoolOfWizardry : era_bridge::WogOption::BattleAcademy);
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["trainingSites"];
}

inline EraGameplayChange update(const IGameInfoCallback & world)
{
	EraGameplayChange packet;
	packet.system = "trainingSites";
	packet.state = state(world);
	return packet;
}

inline std::vector<ArtifactID> allowedArtifacts(const IGameInfoCallback & world)
{
	std::vector<ArtifactID> allowed;
	for(const auto source : battleArtifacts)
	{
		if(source >= 146)
			continue;
		const ArtifactID artifact(source);
		if(world.isAllowed(artifact))
			allowed.push_back(artifact);
	}
	for(const auto key : {"axeOfSmashing", "mithrilMail", "swordOfSharpness", "bowOfSeeking", "hardenedShield"})
	{
		const auto id = LIBRARY->identifiers()->getIdentifier(ModScope::scopeGame(), "artifact", std::string("wake-of-gods.commanders:") + key, true);
		if(id && world.isAllowed(ArtifactID(*id)))
			allowed.emplace_back(*id);
	}
	if(allowed.size() < 3)
		allowed.clear();
	return allowed;
}

inline SpellID selectSpell(CGameHandler & handler, int day)
{
	const auto & world = handler.gameInfo();
	std::vector<SpellID> matches;
	for(const auto spell : LIBRARY->spellh->getDefaultAllowed())
		if(spell.getNum() >= 0 && spell.getNum() < spellPrices.size() && world.isAllowed(spell) && spell.toSpell()->getLevel() == selectedSpellLevel(day))
			matches.push_back(spell);
	if(matches.empty())
		return SpellID::MAGIC_ARROW;
	return matches[handler.getRandomGenerator().nextInt(0, static_cast<int>(matches.size()) - 1)];
}

inline void newDay(CGameHandler & handler)
{
	const auto & world = handler.gameInfo();
	const bool academy = enabled(world, false);
	const bool wizardry = enabled(world, true);
	const auto day = world.getDate(Date::DAY);
	if((!academy && !wizardry) || state(world)["day"].Integer() == day)
		return;
	auto packet = update(world);
	packet.state["day"].Integer() = day;
	packet.state["academyUsed"].Struct().clear();
	packet.state["wizardryUsed"].Struct().clear();
	auto & random = handler.getRandomGenerator();
	if(academy)
	{
		const auto allowed = allowedArtifacts(world);
		packet.state["battleSkill"].Integer() = battleSkills[random.nextInt(0, static_cast<int>(battleSkills.size()) - 1)];
		packet.state["artifact"].Integer() =
			allowed.empty() ? int(ArtifactID::NONE) : allowed[random.nextInt(0, static_cast<int>(allowed.size()) - 1)].getNum();
	}
	if(wizardry)
	{
		packet.state["magicSkill"].Integer() = magicSkills[random.nextInt(0, static_cast<int>(magicSkills.size()) - 1)];
		packet.state["spell"].Integer() = selectSpell(handler, day).getNum();
	}
	handler.sendAndApply(packet);
}

inline bool used(const IGameInfoCallback & world, const CGHeroInstance & hero, bool wizardry)
{
	return state(world)[wizardry ? "wizardryUsed" : "academyUsed"][std::to_string(hero.id.getNum())].Bool();
}

inline void markUsed(CGameHandler & handler, const CGHeroInstance & hero, bool wizardry)
{
	auto packet = update(handler.gameInfo());
	packet.state[wizardry ? "wizardryUsed" : "academyUsed"][std::to_string(hero.id.getNum())].Bool() = true;
	handler.sendAndApply(packet);
}
}
