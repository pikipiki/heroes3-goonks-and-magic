#pragma once

#include "EraCommanderArtifactModel.h"
#include "EraWogOptions.h"
#include "../CSkillHandler.h"
#include "../StartInfo.h"
#include "../callback/IGameInfoCallback.h"
#include "../entities/artifact/CArtifact.h"
#include "../entities/artifact/CArtifactInstance.h"
#include "../entities/artifact/CArtifactSet.h"
#include "../gameState/CGameState.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapping/CMap.h"

namespace era_bridge::commander_artifacts
{
inline bool enabled(const IGameInfoCallback * world)
{
	const auto * start = world ? world->getStartInfo() : nullptr;
	return start && start->mode != EStartMode::CAMPAIGN && wogOptionEnabled(*world, WogOption::EnhancedCommanderArtifacts, false);
}

inline std::array<ArtifactPosition, 2> slots(const CArtifactSet & bearer, const CArtifact & artifact)
{
	using Position = ArtifactPosition;
	constexpr Position empty(Position::PRE_FIRST);
	if(bearer.bearerType() != ArtBearer::HERO || !enabled(bearer.getCallback()))
		return {empty, empty};
	const auto * entry = definition(artifact.getJsonKey());
	if(!entry)
		return {empty, empty};
	constexpr std::array<Position, 7> first{
		Position::RIGHT_HAND, Position::TORSO, Position::HEAD, Position::NECK,
		Position::FEET, Position::LEFT_HAND, Position::RIGHT_RING};
	return {first.at(static_cast<std::size_t>(entry->slot)), entry->slot == WearSlot::Ring ? Position(Position::LEFT_RING) : empty};
}

inline std::optional<ArtifactPosition> firstSlot(const CArtifactSet & bearer, const CArtifact & artifact, bool assumeDestRemoved = false)
{
	for(const auto slot : slots(bearer, artifact))
		if(slot != ArtifactPosition::PRE_FIRST && bearer.isPositionFree(slot, assumeDestRemoved))
			return slot;
	return {};
}

inline const JsonNode & profile(const CMap & map, const CArtifact & artifact)
{
	return map.eraGameplayState["commanderArtifacts"][artifact.getJsonKey()];
}

inline void validate(const JsonNode & state)
{
	std::set<int64_t> skills;
	for(const auto & [key, roll] : state.Struct())
	{
		const auto strength = roll["strength"].Integer();
		const auto skill = roll["skill"].Integer();
		if(!definition(key) || !roll["strength"].isNumber() || !roll["skill"].isNumber()
			|| strength < 1 || strength > 5 || skill < 0 || skill >= SecondarySkill::SKILL_SIZE || !skills.insert(skill).second)
			throw std::runtime_error("Invalid enhanced commander artifact profile");
	}
}

inline std::string description(const IGameInfoCallback & world, const CArtifact & artifact)
{
	const auto base = artifact.getDescriptionTranslated();
	const auto * entry = definition(artifact.getJsonKey());
	if(!entry || !enabled(&world))
		return base;
	const auto & roll = profile(world.gameState().getMap(), artifact);
	if(!roll.isStruct())
		return base;
	MetaString additional;
	additional.appendTextID("tum-era.commander.artifact.regularBonuses");
	for(std::size_t index = 0; index < 4; ++index)
	{
		if(!(entry->primarySkills & (1u << index)))
			continue;
		additional.appendRawString("\n");
		additional.appendTextID("tum-era.commander.artifact.primary");
		additional.replaceNumber(roll["strength"].Integer());
		additional.replaceTextID(std::string("core.priskill.") + std::to_string(index));
	}
	additional.appendRawString("\n");
	additional.appendTextID("tum-era.commander.artifact.secondary");
	additional.replaceRawString(SecondarySkill(roll["skill"].Integer()).toSkill()->getNameTranslated());
	return base + "\n" + additional.toString();
}

inline void equipped(CMap & map, CArtifactSet & bearer, const CArtifactInstance & instance, ArtifactPosition position)
{
	auto * hero = dynamic_cast<CGHeroInstance *>(&bearer);
	const auto & artifact = *instance.getType();
	if(!hero || position == ArtifactPosition::PRE_FIRST || !vstd::contains(slots(bearer, artifact), position))
		return;
	const auto * entry = definition(artifact.getJsonKey());
	const auto & roll = profile(map, artifact);
	if(!entry || !roll.isStruct())
		return;
	const BonusSourceID source(instance.getId());
	const auto selector = Selector::source(BonusSource::ARTIFACT, source);
	if(hero->getExportedBonusList().getFirst(selector))
		return;
	static const std::array stats{PrimarySkill::ATTACK, PrimarySkill::DEFENSE, PrimarySkill::SPELL_POWER, PrimarySkill::KNOWLEDGE};
	for(std::size_t index = 0; index < stats.size(); ++index)
		if(entry->primarySkills & (1u << index))
			hero->addNewBonus(std::make_shared<Bonus>(BonusDuration::PERMANENT, BonusType::PRIMARY_SKILL,
				BonusSource::ARTIFACT, roll["strength"].Integer(), source, BonusSubtypeID(stats[index])));
	const SecondarySkill skill(roll["skill"].Integer());
	const auto rank = hero->getSecSkillLevel(skill);
	if(rank < MasteryLevel::EXPERT)
	{
		hero->setSecSkillLevel(skill, 1, ChangeValueMode::RELATIVE);
		auto marker = std::make_shared<Bonus>(BonusDuration::PERMANENT, BonusType::NONE,
			BonusSource::ARTIFACT, 1, source);
		marker->hidden = true;
		hero->addNewBonus(marker);
	}
}

inline void unequipped(CMap & map, CArtifactSet & bearer, const CArtifactInstance & instance, ArtifactPosition position)
{
	auto * hero = dynamic_cast<CGHeroInstance *>(&bearer);
	if(!hero || position == ArtifactPosition::PRE_FIRST || !vstd::contains(slots(bearer, *instance.getType()), position)
		|| !profile(map, *instance.getType()).isStruct())
		return;
	const auto selector = Selector::source(BonusSource::ARTIFACT, BonusSourceID(instance.getId()));
	const auto skillApplied = hero->getExportedBonusList().getFirst(selector.And(Selector::type()(BonusType::NONE)));
	if(skillApplied)
	{
		const SecondarySkill skill(profile(map, *instance.getType())["skill"].Integer());
		const auto rank = hero->getSecSkillLevel(skill);
		if(rank > MasteryLevel::NONE && rank < MasteryLevel::EXPERT)
			hero->setSecSkillLevel(skill, -1, ChangeValueMode::RELATIVE);
	}
	hero->removeBonuses(selector);
}
}
