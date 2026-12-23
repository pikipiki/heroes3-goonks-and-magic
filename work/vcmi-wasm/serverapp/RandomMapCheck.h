/*
 * RandomMapCheck.h, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#pragma once

#include "../lib/GameLibrary.h"
#include "../lib/gameState/CGameState.h"
#include "../lib/json/JsonNode.h"
#include "../lib/mapping/CMap.h"
#include "../lib/rmg/CMapGenOptions.h"
#include "../lib/rmg/CMapGenerator.h"
#include "../lib/rmg/CRmgTemplate.h"
#include "../lib/rmg/CRmgTemplateStorage.h"

class RandomMapCheck
{
	static constexpr int players = 2;

	CGameState state;
	std::string templateName;
	int side;

	static JsonNode describeTowns(const CMap & map)
	{
		JsonNode towns;
		for(const auto & player : map.players)
			if(player.canAnyonePlay())
				towns.Vector().emplace_back(player.hasMainTown ? player.posOfMainTown.toString() : "");
		return towns;
	}

public:
	RandomMapCheck(std::string name, int mapSide) : templateName(std::move(name)), side(mapSide)
	{
		if(!templateName.empty() && !LIBRARY->tplh->getTemplate(templateName))
			throw std::invalid_argument("Unknown random map template " + templateName);
		state.preInit(LIBRARY);
	}

	JsonNode draw(int seed)
	{
		CMapGenOptions options;
		options.setWidth(side);
		options.setHeight(side);
		options.setLevels(1);
		options.setHumanOrCpuPlayerCount(players);
		options.setCompOnlyPlayerCount(0);
		options.setTeamCount(0);
		options.setCompOnlyTeamCount(0);
		options.setMapTemplate(templateName);
		for(int color = 0; color < players; ++color)
			options.setPlayerTypeForStandardPlayer(PlayerColor(color), EPlayerType::HUMAN);

		JsonNode row;
		row["seed"].Integer() = seed;
		try
		{
			CMapGenerator generator(options, &state, seed);
			const auto map = generator.generate();
			row["towns"] = describeTowns(*map);
			row["finished"].Bool() = generator.finished();
		}
		catch(const std::exception & error)
		{
			row["error"].String() = error.what();
		}
		if(const auto * chosen = options.getMapTemplate())
			row["template"].String() = chosen->getName();
		return row;
	}
};
