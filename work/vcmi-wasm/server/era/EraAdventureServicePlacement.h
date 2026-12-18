#pragma once

#include "EraAdventureServicesCommon.h"
#include "../../lib/mapObjectConstructors/AObjectTypeHandler.h"
#include "../../lib/mapObjectConstructors/CObjectClassesHandler.h"
#include "../../lib/mapObjects/CGTownInstance.h"
#include "../../lib/mapObjects/ObjectTemplate.h"

namespace era_compat::adventure_services
{
struct Site
{
	era_bridge::WogOption option;
	std::string_view group;
	std::string_view subtype;
	bool needsCamp;
};

inline bool fits(const CMap & map, const ObjectTemplate & appearance, const int3 & position, bool needsCamp)
{
	if(!appearance.isVisitable() || (needsCamp && !freeLand(map, position + int3(-1, 1, 0))))
		return false;
	const auto anchor = position + appearance.getVisitableOffset();
	for(int row = 0; row < appearance.getHeight(); ++row)
		for(int column = 0; column < appearance.getWidth(); ++column)
		{
			const auto tile = anchor - int3(column, row, 0);
			if(!freeLand(map, tile) || (appearance.isBlockedAt(column, row) && map.getTile(tile).hasRoad()))
				return false;
		}
	for(int offsetY = -1; offsetY <= 1; ++offsetY)
		for(int offsetX = -1; offsetX <= 1; ++offsetX)
		{
			if(!appearance.isVisitableFrom(offsetX, offsetY) || (!offsetX && !offsetY))
				continue;
			const auto approach = position + int3(offsetX, offsetY, 0);
			if(freeLand(map, approach) && !appearance.getBlockedOffsets().contains(approach - anchor))
				return true;
		}
	return false;
}

inline std::optional<int3> findSite(const CMap & map, const AObjectTypeHandler & type, const int3 & startingTown, bool needsCamp)
{
	for(int radius = 4; radius <= 12; ++radius)
		for(int offsetY = -radius; offsetY <= radius; ++offsetY)
			for(int offsetX = -radius; offsetX <= radius; ++offsetX)
			{
				if(std::abs(offsetX) + std::abs(offsetY) != radius)
					continue;
				const auto position = startingTown + int3(offsetX, offsetY, 0);
				if(!freeLand(map, position) || map.getTile(position).hasRoad())
					continue;
				const auto templates = type.getTemplates(map.getTile(position).getTerrainID());
				if(!templates.empty() && fits(map, *templates.front(), position, needsCamp))
					return position;
			}
	return std::nullopt;
}

inline void place(CGameHandler & handler, const Site & site)
{
	const auto & world = handler.gameInfo();
	if(!era_bridge::adventure_services::enabled(world, site.option))
		return;
	const auto * identifiers = LIBRARY->identifiers();
	const auto group = identifiers->getIdentifier(ModScope::scopeGame(), "object", std::string(site.group), true);
	if(!group)
		return;
	const MapObjectID object(*group);
	const auto indexed = identifiers->getIdentifier(ModScope::scopeGame(), LIBRARY->objtypeh->getJsonKey(object), std::string(site.subtype), true);
	if(!indexed)
		return;
	const MapObjectSubID subtype(*indexed);
	const auto & map = handler.gameState().getMap();
	if(std::any_of(map.objects.begin(), map.objects.end(), [&](const auto & existing)
		{ return existing && existing->ID == object && existing->subID == subtype; }))
		return;
	const auto type = LIBRARY->objtypeh->getHandlerFor(object, subtype);
	for(const auto & [owner, player] : handler.gameState().players)
	{
		const auto towns = player.getTowns();
		if(towns.empty() || !owner.isValidPlayer())
			continue;
		const auto position = findSite(map, *type, towns.front()->visitablePos(), site.needsCamp);
		if(position)
			handler.newObject(handler.createNewObject(*position, object, subtype), owner);
	}
}

inline void placeMissingSites(CGameHandler & handler)
{
	constexpr std::array<Site, 3> sites{{
		{era_bridge::WogOption::TransformationAltar, "wake-of-gods.mapdecorations:zobj014", "wake-of-gods.mapdecorations:zobj014", false},
		{era_bridge::WogOption::MysteriousDwelling, "wake-of-gods.mapdecorations:zobj001", "wake-of-gods.mapdecorations:zobj001", false},
		{era_bridge::WogOption::FreelancerGuild, "core:freelancersGuild", "core:object", true},
	}};
	for(const auto & site : sites)
		place(handler, site);
}
}
