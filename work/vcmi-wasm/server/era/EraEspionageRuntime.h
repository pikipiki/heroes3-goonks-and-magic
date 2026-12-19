#pragma once

#include "../../lib/texts/CGeneralTextHandler.h"
#include "EraEspionageOperations.h"
#include "EraFreelancerDialogs.h"

namespace era_compat::espionage
{
enum class Order
{
	Infiltrate,
	Protect,
	Withdraw,
	Report,
	Resource,
	Spell,
	Sabotage,
	Garrison,
	Dwelling
};

struct Actor
{
	ObjectInstanceID hero;
	PlayerColor owner;
};

struct Choice
{
	Order order;
	std::string label;
	int value = 0;
};

inline const CGHeroInstance * actingHero(CGameHandler & handler, Actor actor)
{
	const auto & world = handler.gameInfo();
	const auto * hero = world.getHero(actor.hero);
	return hero && hero->getOwner() == actor.owner && eligible(world, *hero) ? hero : nullptr;
}

inline std::string label(const char * name)
{
	return LIBRARY->generaltexth->translate(std::string("tum-era.espionage.") + name);
}

inline void choose(
	CGameHandler & handler,
	PlayerColor owner,
	const MetaString & title,
	const std::vector<Choice> & choices,
	const std::function<void(const Choice &)> & selected
)
{
	if(choices.empty())
	{
		adventure_services::notice(handler, owner, "tum-era.espionage.empty");
		return;
	}
	BlockingDialog dialog(true, true);
	dialog.player = owner;
	dialog.text = title;
	int index = 0;
	for(const auto & choice : choices)
	{
		dialog.text.appendRawString("\n" + std::to_string(++index) + ". " + choice.label);
		dialog.components.emplace_back(ComponentType::LEVEL, index);
	}
	freelancers::prompt(
		handler,
		dialog,
		[choices, selected](std::optional<int32_t> reply)
		{
			const auto answer = reply.value_or(0);
			if(answer > 0 && static_cast<std::size_t>(answer) <= choices.size())
				selected(choices[answer - 1]);
		}
	);
}

inline bool targetAllowed(const IGameInfoCallback & world, const CGTownInstance & town, Actor actor, bool counter)
{
	if(counter)
		return town.getOwner() == actor.owner && !protectedTown(world, town);
	return town.getOwner() != actor.owner && world.isVisibleFor(town.visitablePos(), actor.owner);
}

inline void assign(CGameHandler & handler, Actor actor, ObjectInstanceID target, bool counter)
{
	const auto & world = handler.gameInfo();
	const auto * hero = actingHero(handler, actor);
	const auto * town = world.getTown(target);
	if(!hero || !town || !targetAllowed(world, *town, actor, counter))
		return;
	if(counter && hero->getSecSkillLevel(SecondarySkill::SCOUTING) < 3)
		return;
	auto agent = spy(world, *hero);
	if(agent.assignment != Assignment::Ready)
		return;
	agent.assignment = counter ? Assignment::Protecting : Assignment::Infiltrating;
	agent.town = target;
	agent.departed = world.getDate(Date::DAY);
	if(!counter)
		agent.rank = 0;
	save(handler, *hero, agent);
	adventure_services::notice(handler, actor.owner, counter ? "tum-era.espionage.protectSent" : "tum-era.espionage.spySent");
}

inline void towns(CGameHandler & handler, Actor actor, bool counter)
{
	const auto & world = handler.gameInfo();
	std::vector<Choice> options;
	for(const auto townId : world.gameState().getMap().getAllTowns())
	{
		const auto * town = world.getTown(townId);
		if(town && targetAllowed(world, *town, actor, counter))
			options.push_back({counter ? Order::Protect : Order::Infiltrate, town->getNameTranslated(), townId.getNum()});
	}
	choose(
		handler,
		actor.owner,
		MetaString::createFromTextID(counter ? "tum-era.espionage.chooseFriendly" : "tum-era.espionage.chooseEnemy"),
		options,
		[&handler, actor, counter](const Choice & option)
		{
			assign(handler, actor, ObjectInstanceID(option.value), counter);
		}
	);
}

inline Mission missionFor(Order order)
{
	switch(order)
	{
		case Order::Resource:
			return Mission::Resource;
		case Order::Spell:
			return Mission::Spell;
		case Order::Sabotage:
			return Mission::Sabotage;
		case Order::Garrison:
			return Mission::Garrison;
		case Order::Dwelling:
			return Mission::Dwelling;
		default:
			return Mission::Report;
	}
}

inline bool canOperate(const IGameInfoCallback & world, const CGTownInstance & town, const CGHeroInstance & hero, const Spy & agent)
{
	return agent.assignment == Assignment::Infiltrating && town.getOwner() != hero.getOwner()
		&& world.getDate(Date::DAY) >= agent.departed + travelDays(agent.assignment);
}

inline int operationRisk(CGameHandler & handler, const CGHeroInstance & hero, const CGTownInstance & town, const Spy & agent, int previous)
{
	int dice = 0;
	for(int index = 0; index < 5; ++index)
		dice += handler.getRandomGenerator().nextInt(1, 21);
	const TownSecurity security{
		.fort = town.fortLevel(),
		.sameFaction = hero.getFactionID() == town.getFactionID(),
		.counterspy = protectedTown(handler.gameInfo(), town),
	};
	return risk(dice, agent.rank, security, previous);
}

inline bool permitted(const CGHeroInstance & hero, const CGTownInstance & town, Mission mission)
{
	const auto rank = hero.getSecSkillLevel(SecondarySkill::SCOUTING);
	if(mission == Mission::Report)
		return true;
	if(mission == Mission::Resource || mission == Mission::Spell)
		return rank >= 2 && town.getOwner().isValidPlayer();
	if(mission == Mission::Sabotage)
		return rank >= 2;
	return rank >= 3;
}

inline void operate(CGameHandler & handler, Actor actor, const Choice & option, int day)
{
	const auto & world = handler.gameInfo();
	const auto * hero = actingHero(handler, actor);
	if(!hero || world.getDate(Date::DAY) != day)
		return;
	auto agent = spy(world, *hero);
	const auto * town = world.getTown(agent.town);
	const auto mission = missionFor(option.order);
	if(!town || !canOperate(world, *town, *hero, agent) || !permitted(*hero, *town, mission))
		return;
	int spellLevel = 0;
	if(mission == Mission::Spell)
	{
		const SpellID spell(option.value);
		const auto available = guildSpells(*town);
		if(std::find(available.begin(), available.end(), spell) == available.end())
			return;
		spellLevel = spell.toSpell()->getLevel();
	}
	if(agent.operationsDay != day)
	{
		agent.operationsDay = day;
		agent.operations = 0;
	}
	const bool report = mission == Mission::Report;
	const auto roll = [&]
	{
		return operationRisk(handler, *hero, *town, agent, report ? std::max(0, agent.operations - 1) : agent.operations);
	};
	const auto [value, score] = mission == Mission::Sabotage ? attemptSabotage(
																   [&](int low, int high)
																   {
																	   return handler.getRandomGenerator().nextInt(low, high);
																   },
																   roll,
																   [&](int building)
																   {
																	   return town->hasBuilt(BuildingID(building));
																   }
															   )
															 : SabotageAttempt{option.value, roll()};
	if(exposed(mission, score, spellLevel))
	{
		save(handler, *hero, {});
		adventure_services::notice(handler, actor.owner, "tum-era.espionage.exposed");
		return;
	}
	if(!report)
		++agent.operations;
	const bool success = score <= succeedsThrough(mission, spellLevel) && execute(handler, *hero, *town, agent, mission, value, score);
	if(success)
		++agent.rank;
	save(handler, *hero, agent);
	if(!report && (!success || (mission != Mission::Resource && mission != Mission::Sabotage)))
		adventure_services::notice(handler, actor.owner, success ? "tum-era.espionage.success" : "tum-era.espionage.failed");
}

inline void withdraw(CGameHandler & handler, Actor actor, const CGHeroInstance & hero, const Spy & agent)
{
	const auto * town = handler.gameInfo().getTown(agent.town);
	if(agent.assignment == Assignment::Infiltrating || (agent.assignment == Assignment::Protecting && !town))
	{
		save(handler, hero, Spy{Assignment::Ready});
		return;
	}
	if(agent.assignment != Assignment::Protecting)
		return;
	BlockingDialog dialog(true, false);
	dialog.player = actor.owner;
	dialog.text.appendTextID("tum-era.espionage.withdrawCounterspy");
	dialog.text.replaceRawString(town->getNameTranslated());
	freelancers::prompt(
		handler,
		dialog,
		[&handler, actor, target = agent.town](std::optional<int32_t> reply)
		{
			const auto * current = actingHero(handler, actor);
			if(reply.value_or(0) != 1 || !current)
				return;
			const auto assignment = spy(handler.gameInfo(), *current);
			if(assignment.assignment == Assignment::Protecting && assignment.town == target)
				save(handler, *current, Spy{Assignment::Ready});
		}
	);
}

inline void resolve(CGameHandler & handler, Actor actor, const Choice & choice)
{
	const auto & world = handler.gameInfo();
	const auto * hero = actingHero(handler, actor);
	if(!hero)
		return;
	const auto agent = spy(world, *hero);
	if(choice.order == Order::Withdraw)
	{
		withdraw(handler, actor, *hero, agent);
		return;
	}
	if(choice.order == Order::Infiltrate || choice.order == Order::Protect)
	{
		towns(handler, actor, choice.order == Order::Protect);
		return;
	}
	const auto * town = world.getTown(agent.town);
	if(!town || !canOperate(world, *town, *hero, agent))
		return;
	const int day = world.getDate(Date::DAY);
	if(choice.order != Order::Resource && choice.order != Order::Spell && choice.order != Order::Dwelling)
	{
		operate(handler, actor, choice, day);
		return;
	}
	std::vector<Choice> options;
	if(choice.order == Order::Resource)
		for(const auto resource : LIBRARY->resourceTypeHandler->getAllObjects())
			options.push_back({Order::Resource, LIBRARY->resourceTypeHandler->getById(resource)->getNameTranslated(), resource.getNum()});
	if(choice.order == Order::Spell)
		for(const auto spell : guildSpells(*town))
			options.push_back({Order::Spell, spell.toSpell()->getNameTranslated(), spell.getNum()});
	if(choice.order == Order::Dwelling)
		for(std::size_t index = 0; index < town->creatures.size(); ++index)
			if(!town->creatures[index].second.empty())
				options.push_back({Order::Dwelling, town->creatures[index].second.front().toCreature()->getNamePluralTranslated(), static_cast<int>(index)});
	choose(
		handler,
		actor.owner,
		MetaString::createFromTextID("tum-era.espionage.chooseOperation"),
		options,
		[&handler, actor, day](const Choice & selected)
		{
			operate(handler, actor, selected, day);
		}
	);
}

inline bool open(CGameHandler & handler, Actor actor)
{
	const auto & world = handler.gameInfo();
	const auto * hero = actingHero(handler, actor);
	if(!hero)
		return false;
	const auto agent = spy(world, *hero);
	const auto * town = world.getTown(agent.town);
	auto title = MetaString::createFromTextID("tum-era.espionage.chooseOperation");
	std::vector<Choice> options;
	const auto rank = hero->getSecSkillLevel(SecondarySkill::SCOUTING);
	const int arrival = agent.departed + travelDays(agent.assignment);
	const int day = world.getDate(Date::DAY);
	if(town && (agent.assignment == Assignment::Infiltrating || agent.assignment == Assignment::Protecting) && day < arrival)
	{
		InfoWindow notice;
		notice.player = actor.owner;
		notice.text.appendTextID("tum-era.espionage.travelling");
		notice.text.replaceRawString(town->getNameTranslated());
		notice.text.replaceNumber(arrival - day);
		handler.showInfoDialog(&notice);
		return true;
	}
	if(town && agent.assignment == Assignment::Infiltrating && town->getOwner() == actor.owner)
	{
		save(handler, *hero, Spy{Assignment::Ready});
		InfoWindow notice;
		notice.player = actor.owner;
		notice.text.appendTextID("tum-era.espionage.returned");
		notice.text.replaceRawString(town->getNameTranslated());
		handler.showInfoDialog(&notice);
		return true;
	}
	const auto add = [&options](Order order, const char * name)
	{
		options.push_back({order, label(name)});
	};
	if(agent.assignment == Assignment::None)
		adventure_services::notice(handler, actor.owner, "tum-era.espionage.untrained");
	else if(agent.assignment == Assignment::Ready)
	{
		add(Order::Infiltrate, "infiltrate");
		if(rank >= 3)
			add(Order::Protect, "protect");
	}
	else
	{
		add(Order::Withdraw, "withdraw");
		if(town && canOperate(world, *town, *hero, agent))
		{
			title = MetaString::createFromTextID("tum-era.espionage.activeOrders");
			title.replaceNumber(agent.rank);
			title.replaceRawString(town->getNameTranslated());
			add(Order::Report, "reportOrder");
			if(rank >= 2 && town->getOwner().isValidPlayer())
			{
				add(Order::Resource, "resourceOrder");
				add(Order::Spell, "spellOrder");
			}
			if(rank >= 2)
				add(Order::Sabotage, "sabotage");
			if(rank >= 3)
			{
				add(Order::Garrison, "garrison");
				add(Order::Dwelling, "dwelling");
			}
		}
	}
	if(!options.empty())
		choose(
			handler,
			actor.owner,
			title,
			options,
			[&handler, actor](const Choice & option)
			{
				resolve(handler, actor, option);
			}
		);
	return true;
}
}
