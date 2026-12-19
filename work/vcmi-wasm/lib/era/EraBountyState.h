#pragma once

#include "../CPlayerState.h"
#include "../GameLibrary.h"
#include "../gameState/CGameState.h"
#include "../mapObjects/CGHeroInstance.h"
#include "../mapping/CMap.h"
#include "../texts/CGeneralTextHandler.h"
#include "EraClassicWogOptions.h"

namespace era_compat::bounty
{
inline bool enabled(const IGameInfoCallback & world)
{
	return era_bridge::classicWogOptionEnabled(world, era_bridge::WogOption::BountyHunting);
}

inline const JsonNode & state(const IGameInfoCallback & world)
{
	return world.gameState().getMap().eraGameplayState["bountyHunting"];
}

inline PlayerColor active(const JsonNode & value)
{
	const auto & color = value["active"];
	return color.isNull() ? PlayerColor::NEUTRAL : PlayerColor(color.Integer());
}

inline PlayerColor active(const IGameInfoCallback & world)
{
	return active(state(world));
}

inline PlayerColor activating(const IGameInfoCallback & world, const JsonNode & next)
{
	const auto color = active(next);
	return color != active(world) ? color : PlayerColor::NEUTRAL;
}

inline bool outlaw(const IGameInfoCallback & world, PlayerColor color)
{
	return color.isValidPlayer() && enabled(world) && active(world) == color;
}

inline int reward(const IGameInfoCallback & world, const CGHeroInstance & hero)
{
	if(!outlaw(world, hero.getOwner()))
		return 0;
	return static_cast<int>(state(world)["bands"][std::to_string(hero.id.getNum())]["reward"].Integer());
}

inline void setLobbyPlayer(StartInfo & start, PlayerColor color)
{
	auto & settings = start.playerInfos[color];
	settings.color = color;
	settings.compOnly = true;
	settings.name = LIBRARY->generaltexth->allTexts[468];
	settings.connectedPlayerIDs.clear();
}

inline bool freeColor(const CGameState & game, PlayerColor color)
{
	const auto * player = game.getPlayerState(color, false);
	return player ? player->status == EPlayerStatus::LOSER && player->checkVanquished() : !game.getMap().players[color.getNum()].canAnyonePlay();
}

inline void activatePlayer(CGameState & game, PlayerColor color)
{
	auto & map = game.getMap();
	const TeamID bandTeam(static_cast<int>(PlayerColor::PLAYER_LIMIT_I + color.getNum()));
	auto [entry, newPlayer] = game.players.try_emplace(color, &game);
	auto & player = entry->second;
	if(auto oldTeam = game.teams.find(player.team); !newPlayer && oldTeam != game.teams.end())
	{
		oldTeam->second.players.erase(color);
		player.detachFrom(oldTeam->second);
	}
	player.color = color;
	player.team = bandTeam;
	player.human = false;
	player.status = EPlayerStatus::INGAME;
	player.daysWithoutCastle.reset();
	player.cheated = false;
	player.enteredWinningCheatCode = false;
	player.enteredLosingCheatCode = false;
	constexpr std::array initial{30, 15, 30, 15, 15, 15, 30000};
	player.resources = ResourceSet();
	for(std::size_t index = 0; index < initial.size(); ++index)
		player.resources[GameResID(index)] = initial[index];

	auto [team, created] = game.teams.try_emplace(bandTeam);
	auto & group = team->second;
	group.id = bandTeam;
	group.players.insert(color);
	if(created)
		group.attachTo(game.globalEffects);
	group.fogOfWarMap = MapTilesStorage<uint8_t>(int3(map.width, map.height, map.levels()));
	group.scoutedObjects.clear();
	player.attachTo(group);
	setLobbyPlayer(*game.getStartInfo(), color);
	map.players[color.getNum()].canHumanPlay = false;
	map.players[color.getNum()].canComputerPlay = true;
	map.players[color.getNum()].team = bandTeam;
}

inline void apply(CGameState & game, const JsonNode & next)
{
	auto & map = game.getMap();
	const auto & previous = std::as_const(map).eraGameplayState["bountyHunting"];
	if(const auto color = activating(game, next); color.isValidPlayer() && freeColor(game, color))
		activatePlayer(game, color);
	for(const auto & [object, band] : previous["bands"].Struct())
		if(next["bands"][object].isNull())
			if(auto * hero = game.getHero(ObjectInstanceID(band["id"].Integer())))
				hero->patrol = {};
	for(const auto & entry : next["bands"].Struct())
	{
		const auto & band = entry.second;
		if(auto * hero = game.getHero(ObjectInstanceID(band["id"].Integer())))
		{
			hero->patrol.patrolling = true;
			hero->patrol.initialPos = {int(band["x"].Integer()), int(band["y"].Integer()), int(band["z"].Integer())};
			hero->patrol.patrolRadius = 10;
		}
	}
}
}
