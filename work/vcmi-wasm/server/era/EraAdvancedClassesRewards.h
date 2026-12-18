#pragma once

#include "../../lib/CPlayerState.h"
#include "../../lib/ResourceSet.h"
#include "../../lib/mapObjects/CGTownInstance.h"
#include "../../lib/networkPacks/StackLocation.h"
#include "EraAdvancedClassesRuntime.h"
#include "EraFreelancerDialogs.h"

namespace era_compat::advanced_classes
{
inline void applyNobility(CGameHandler & handler, const CGTownInstance & town, const CGHeroInstance & hero)
{
	if(!hero.getOwner().isValidPlayer() || hero.getOwner() != town.getOwner())
		return;
	const int rank = skillRank(hero, SecondarySkill::NAVIGATION);
	if(rank < master)
		return;
	const int week = (handler.gameInfo().getDate(Date::DAY) - 1) / 7 + 1;
	auto progress = state(handler.gameInfo());
	auto & record = progress[heroKey(hero)];
	if(record["nobilityWeek"].Integer() >= week)
		return;

	SetAvailableCreatures availability;
	availability.tid = town.id;
	availability.creatures = town.creatures;
	InfoWindow notice;
	notice.player = hero.getOwner();
	notice.text.appendTextID("tum-era.advancedClasses.nobility.visit");
	const bool sash = hero.hasArt(ArtifactID(68), true, false);
	const bool set = sash && hero.hasArt(ArtifactID(66), true, false) && hero.hasArt(ArtifactID(67), true, false);
	for(std::size_t tier = 0; tier < nobilityRecruits.front().size() && tier < availability.creatures.size(); ++tier)
	{
		auto & [available, creatures] = availability.creatures[tier];
		if(creatures.empty())
			continue;
		const int extra = nobilityRecruits[rank - master][tier] + (sash ? 6 - static_cast<int>(tier) : 0) + (set ? std::max(1, 6 - static_cast<int>(tier)) : 0);
		const auto added = std::min<ui32>(extra, std::numeric_limits<ui32>::max() - available);
		available += added;
		if(added)
			notice.components.emplace_back(ComponentType::CREATURE, creatures.back(), added);
	}
	if(notice.components.empty())
		return;

	record["class"].Integer() = chosenClass(hero);
	record["nobilityWeek"].Integer() = week;
	EraGameplayChange change;
	change.system = "advancedClasses";
	change.state = std::move(progress);
	handler.sendAndApply(change);
	handler.sendAndApply(availability);
	if(handler.gameInfo().getPlayerState(hero.getOwner())->isHuman())
		handler.showInfoDialog(&notice);
}

struct DiplomacyOffer
{
	ObjectInstanceID hero;
	PlayerColor owner;
	SlotID slot;
	CreatureID creature;
	int amount;
	TResources cost;
};

inline int diplomacyQuantity(CGameHandler & handler, int roster, int tier, int maximum)
{
	auto & random = handler.getRandomGenerator();
	int amount = std::clamp<int64_t>(static_cast<int64_t>(roster) * random.nextInt(2, maximum) / 100, 1, 1000);
	if(tier <= 4 && amount <= 1)
		amount = random.nextInt(2, 4);
	if(tier <= 3 && amount <= 2)
		amount = random.nextInt(3, 6);
	if(tier <= 1 && amount <= 5)
		amount = random.nextInt(5, 10);
	return amount;
}

inline bool acceptDiplomacy(CGameHandler & handler, const DiplomacyOffer & offer)
{
	const auto & world = handler.gameInfo();
	const auto * hero = world.getHero(offer.hero);
	const auto * player = world.getPlayerState(offer.owner, false);
	if(!hero || !player || hero->getOwner() != offer.owner || !hero->hasStackAtSlot(offer.slot) || hero->getCreature(offer.slot)->getId() != offer.creature
	   || !player->resources.canAfford(offer.cost) || hero->getStackCount(offer.slot) > std::numeric_limits<int>::max() - offer.amount)
		return false;
	if(!handler.changeStackCount({offer.hero, offer.slot}, offer.amount, ChangeValueMode::RELATIVE))
		return false;
	handler.giveResources(offer.owner, -offer.cost);
	return true;
}

inline void offerDiplomacy(CGameHandler & handler, const CGHeroInstance & hero)
{
	const int rank = skillRank(hero, SecondarySkill::DIPLOMACY);
	if(rank < master || hero.Slots().empty())
		return;
	const auto * player = handler.gameInfo().getPlayerState(hero.getOwner(), false);
	if(!player)
		return;

	const bool quill = hero.hasArt(ArtifactID(66), true, false);
	const bool ring = hero.hasArt(ArtifactID(67), true, false);
	const bool sash = hero.hasArt(ArtifactID(68), true, false);
	const bool set = quill && ring && sash;
	const int chance = numericValue(SecondarySkill::DIPLOMACY, rank) + (ring ? 10 : 0) + (set ? 10 : 0);
	auto & random = handler.getRandomGenerator();
	if(random.nextInt(99) >= chance)
		return;

	const auto slot = std::next(hero.Slots().begin(), random.nextInt(static_cast<int>(hero.Slots().size()) - 1))->first;
	const auto * creature = hero.getCreature(slot);
	const int amount = diplomacyQuantity(handler, hero.getStackCount(slot), creature->getLevel(), 4 + (sash ? 2 : 0) + (set ? 2 : 0));
	DiplomacyOffer offer{hero.id, hero.getOwner(), slot, creature->getId(), amount, {}};
	for(int resource = 0; resource < GameConstants::RESOURCE_QUANTITY; ++resource)
	{
		const GameResID id(resource);
		const int percent = 100 - (quill ? 15 : 0) - (set ? 15 : 0);
		const int price = creature->getRecruitCost(id);
		const auto base = static_cast<int64_t>(price) * amount * (id == GameResID::GOLD ? 250 : 100) / 100;
		offer.cost[id] = std::min<int64_t>(std::numeric_limits<int>::max(), base * percent / 100);
	}
	offer.cost[GameResID::GOLD] = std::max(offer.cost[GameResID::GOLD], 1);
	if(!player->isHuman())
	{
		acceptDiplomacy(handler, offer);
		return;
	}
	if(!player->resources.canAfford(offer.cost))
		return;

	BlockingDialog dialog(true, false);
	dialog.player = offer.owner;
	dialog.text.appendTextID("tum-era.advancedClasses.diplomacy.offer");
	dialog.components.emplace_back(ComponentType::CREATURE, offer.creature, amount);
	for(int resource = 0; resource < GameConstants::RESOURCE_QUANTITY; ++resource)
		if(const GameResID id(resource); offer.cost[id] > 0)
			dialog.components.emplace_back(ComponentType::RESOURCE, id, offer.cost[id]);
	freelancers::prompt(
		handler,
		dialog,
		[&handler, offer](std::optional<int32_t> reply)
		{
			if(reply.value_or(0) == 1)
				acceptDiplomacy(handler, offer);
		}
	);
}
}
