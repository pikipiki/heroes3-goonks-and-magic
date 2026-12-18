#pragma once

#include "../../lib/era/EraAdvancedCommanderClassState.h"
#include "../../lib/mapObjects/army/CCommanderInstance.h"
#include "../../lib/networkPacks/PacksForClientBattle.h"
#include "EraFreelancerDialogs.h"

namespace era_compat::advanced_commander
{
inline bool eligible(const CGHeroInstance * hero)
{
	if(!hero || !hero->getCommander() || !advanced_classes::enabled(*hero->cb))
		return false;
	const auto * owner = hero->cb->getPlayerState(hero->getOwner(), false);
	return owner && owner->isHuman();
}

inline EraGameplayChange change(CGameHandler & handler)
{
	EraGameplayChange packet;
	packet.system = "advancedClasses";
	packet.state = advanced_classes::state(handler.gameInfo());
	return packet;
}

inline JsonNode & progress(EraGameplayChange & packet, const CGHeroInstance & hero)
{
	auto & entry = packet.state[advanced_classes::heroKey(hero)];
	entry["class"].Integer() = advanced_classes::chosenClass(hero);
	return entry["commander"];
}

inline void recordKills(CGameHandler & handler, const CGHeroInstance * hero, const BattleAttack & attack)
{
	if(!eligible(hero))
		return;
	const auto & existing = record(*hero);
	const int pending = existing["battleKills"].Integer();
	if(pending >= battleKillLimit)
		return;
	const int kills = std::ranges::count_if(
		attack.bsa,
		[attacker = attack.stackAttacking](const auto & target)
		{
			return target.attackerID == attacker && target.stackAttacked != attacker && target.killed() && !target.cloneKilled();
		}
	);
	if(!kills)
		return;
	auto packet = change(handler);
	progress(packet, *hero)["battleKills"].Integer() = std::min(pending + kills, battleKillLimit);
	handler.sendAndApply(packet);
}

inline void finishBattle(CGameHandler & handler, const CGHeroInstance * hero, bool replay)
{
	if(!eligible(hero))
		return;
	const auto & before = record(*hero);
	const int pending = before["battleKills"].Integer();
	if(pending <= 0)
		return;
	auto packet = change(handler);
	auto & data = progress(packet, *hero);
	data.Struct().erase("battleKills");
	if(!replay)
	{
		const auto selected = role(*hero);
		const int previous = before["kills"].Integer();
		const int next = std::min(previous + pending, killLimit(selected, hero->getCommander()->getLevel()));
		data["kills"].Integer() = next;
		if(selected == Role::Ancient)
		{
			auto & statistics = data["ancient"].Vector();
			statistics.resize(8);
			for(int gained = previous; gained < next; ++gained)
				statistics[handler.getRandomGenerator().nextInt(7)].Integer()++;
		}
	}
	handler.sendAndApply(packet);
}

inline std::vector<Role> choices(const CGHeroInstance & hero)
{
	const auto selected = role(hero);
	const int kills = record(hero)["kills"].Integer();
	if(selected == Role::None && kills > 0)
		return {baseRoles.begin(), baseRoles.end()};
	const int index = static_cast<int>(selected) - 1;
	if(kills < promotionKills || index < 0 || index >= static_cast<int>(upgrades.size()))
		return {};
	std::vector<Role> options;
	for(const auto upgrade : upgrades[index])
		if(upgrade != Role::None)
			options.push_back(upgrade);
	return options;
}

inline void choose(CGameHandler & handler, const CGHeroInstance & hero)
{
	if(!eligible(&hero) || !hero.getCommander()->alive)
		return;
	const auto options = choices(hero);
	if(options.empty())
		return;
	BlockingDialog dialog(true, true);
	dialog.player = hero.getOwner();
	dialog.text.appendTextID("tum-era.commander.role.choose");
	for(std::size_t index = 0; index < options.size(); ++index)
	{
		dialog.text.appendEOL();
		dialog.text.appendNumber(index + 1);
		dialog.text.appendRawString(". ");
		dialog.text.appendTextID(name(options[index]));
		dialog.components.emplace_back(ComponentType::LEVEL, index + 1);
	}
	freelancers::prompt(
		handler,
		dialog,
		[&handler, heroId = hero.id, owner = hero.getOwner(), options](std::optional<int32_t> reply)
		{
			const int answer = reply.value_or(0);
			const auto * current = handler.gameInfo().getHero(heroId);
			if(!current || current->getOwner() != owner || !eligible(current) || answer < 1 || static_cast<std::size_t>(answer) > options.size())
				return;
			const auto selected = options[answer - 1];
			if(!vstd::contains(choices(*current), selected))
				return;
			auto packet = change(handler);
			auto & data = progress(packet, *current);
			if(role(*current) != Role::None)
				data["kills"].Integer() = 0;
			data["role"].Integer() = static_cast<int>(selected);
			handler.sendAndApply(packet);
		}
	);
}
}
