/*
 * HostedRestoreServer.h, part of VCMI engine
 *
 * License: GNU General Public License v2.0 or later
 */

#pragma once

#include "TurnCheckpointServer.h"

#include "../lib/mapping/CMapHeader.h"
#include "../lib/mapping/GoonkScenario.h"
#include "../lib/mapObjects/CGHeroInstance.h"
#include "../server/queries/QueriesProcessor.h"
#include "../lib/networkPacks/PacksForLobby.h"
#include "../lib/serializer/GameConnection.h"

class HostedRestoreServer final : public TurnCheckpointServer
{
	using Clock = std::chrono::steady_clock;
	const std::string gatewayKey;
	std::map<NetworkConnectionPtr, Clock::time_point> pending;
	std::map<NetworkConnectionPtr, PlayerColor> authorized;
	bool ready = false;
	std::set<PlayerColor> humanSeats;
	static constexpr auto aiConnection = static_cast<GameConnectionID>(9);
	static constexpr size_t largestRequest = 1024 * 1024;

	struct Encounter
	{
		PlayerColor attacker;
		PlayerColor defender;
		ObjectInstanceID hero;
		int3 destination;
	};
	std::optional<Encounter> waitingEncounter;
	std::optional<PlayerColor> completedEncounter;

	bool connected(PlayerColor color) const
	{
		return std::any_of(activeConnections.begin(), activeConnections.end(), [color](const auto & client) {
			return client->connectionID == connectionFor(color);
		});
	}

	static GameConnectionID connectionFor(PlayerColor color)
	{
		return vstd::next(GameConnectionID::FIRST_CONNECTION, color.getNum());
	}

public:
	HostedRestoreServer(uint16_t port, std::string key)
		: TurnCheckpointServer(port, false, true, false)
		, gatewayKey(std::move(key))
	{
		if(gatewayKey.size() != 43 || gatewayKey.find_first_not_of("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-") != std::string::npos)
			throw std::runtime_error("Invalid hosted gateway key");
	}

	bool matchFinished() const
	{
		const auto & players = gh->gameState().players;
		return !players.empty() && std::none_of(players.begin(), players.end(), [](const auto & entry) {
			return entry.second.isHuman() && entry.second.status == EPlayerStatus::INGAME;
		});
	}

	static std::set<PlayerColor> parseSeats(const std::string & colors)
	{
		std::set<PlayerColor> seats;
		for(const auto color : colors)
		{
			if(color < '0' || color > '7' || !seats.emplace(color - '0').second)
				throw std::runtime_error("Invalid hosted seat roster");
		}
		if(!seats.contains(PlayerColor(0)))
			throw std::runtime_error("Hosted matches require a red host seat");
		return seats;
	}

	static bool supportsMap(const CMapInfo & map, const std::set<PlayerColor> & seats)
	{
		if(!map.mapHeader || map.mapHeader->battleOnly || map.amountOfPlayersOnMap != seats.size())
			return false;
		return std::all_of(seats.begin(), seats.end(), [&](PlayerColor color)
		{
			return map.mapHeader->players.at(color.getNum()).canHumanPlay;
		});
	}

	static std::set<PlayerColor> mapSeats(const CMapInfo & map)
	{
		std::set<PlayerColor> result;
		if(map.mapHeader && !map.mapHeader->battleOnly)
			for(size_t index = 0; index < map.mapHeader->players.size(); ++index)
			{
				const auto & player = map.mapHeader->players[index];
				if(player.canHumanPlay || player.canComputerPlay)
					result.emplace(index);
			}
		return result;
	}

	void start(const std::string & mapName, const std::string & colors, const JsonNode & factions, double turnMinutes, bool cheatsAllowed = false)
	{
		if(!(turnMinutes >= 0 && turnMinutes <= 10) || (mapName.empty() && turnMinutes != 0))
			throw std::runtime_error("Invalid hosted turn timer");
		humanSeats = parseSeats(colors);
		if(mapName.empty())
			loadTurnCheckpoint();
		else
		{
			auto map = std::make_shared<CMapInfo>();
			map->mapInit(mapName);
			const auto slots = mapSeats(*map);
			if(slots.size() < 2 || !std::includes(slots.begin(), slots.end(), humanSeats.begin(), humanSeats.end()))
				throw std::runtime_error("Invalid hosted map roster");
			for(const auto color : slots)
			{
				const auto & slot = map->mapHeader->players.at(color.getNum());
				if(humanSeats.contains(color) ? !slot.canHumanPlay : !slot.canComputerPlay)
					throw std::runtime_error("Player type is unavailable for this color");
			}
			si->mode = EStartMode::NEW_GAME;
			si->difficulty = 1;
			updateStartInfoOnMapChange(map);
			for(const auto color : humanSeats)
			{
				const auto id = vstd::next(PlayerConnectionID::FIRST_HUMAN, color.getNum());
				playerNames.emplace(id, ClientPlayer{connectionFor(color), color.toString()});
				setPlayerConnectedId(si->playerInfos.at(color), id);
			}
			si->turnTimerInfo = TurnTimerInfo{};
			si->turnTimerInfo.turnTimer = static_cast<int>(turnMinutes * 60000);
			if(!factions.isNull())
			{
				if(factions.Vector().size() != slots.size())
					throw std::runtime_error("Hosted factions do not match the seat roster");
				size_t index = 0;
				for(const auto color : slots)
				{
					const auto & chosen = factions.Vector().at(index++);
					if(chosen.isNull())
						continue;
					const FactionID faction(chosen.Integer());
					const auto & player = getPlayerInfo(color);
					if(!allowsCastleChoice(player) || !player.allowedFactions.contains(faction))
						throw std::runtime_error("Hosted faction is unavailable on this map");
					optionSetCastle(color, faction);
				}
			}
		}

		// Apply the immutable setting supplied by the authenticated match registry.
		si->extraOptionsInfo.cheatsAllowed = cheatsAllowed;
		if(gh)
			gh->gs->getStartInfo()->extraOptionsInfo.cheatsAllowed = cheatsAllowed;

		if(si->simturnsInfo.requiredTurns || si->simturnsInfo.optionalTurns
			|| mi->mapHeader->battleOnly || (gh && !gh->gameState().currentBattles.empty()))
			throw std::runtime_error("Hosted matches require a sequential multiplayer adventure");

		playerNames.clear();
		hostClientId = GameConnectionID::INVALID;
		for(const auto & [color, player] : si->playerInfos)
		{
			if(player.isControlledByHuman() != humanSeats.contains(color))
				throw std::runtime_error("Hosted roster and human map slots do not match");
			if(player.isControlledByAI())
			{
				hostClientId = aiConnection;
				continue;
			}
			if(player.connectedPlayerIDs.size() != 1)
				throw std::runtime_error("Hosted match found a shared player assignment");
			if(!playerNames.emplace(*player.connectedPlayerIDs.begin(), ClientPlayer{connectionFor(color), player.name}).second)
				throw std::runtime_error("Hosted match found a shared player assignment");
		}

		if(playerNames.size() != humanSeats.size())
			throw std::runtime_error("Hosted roster contains an unknown color");

		if(!mapName.empty())
		{
			verifyStateBeforeStart(false);
			if(!prepareToStartGame())
				throw std::runtime_error("The hosted map could not be started");
			ready = true;
		}
		if(mapName.empty())
			restoreEncounter(humanSeats);
		startGameImmediately();
		ready = true;
		prepare(false, false);
		const auto port = getNetworkServer().start(getPort(), true);
		logGlobal->info("Hosted match listening on loopback port %d", port);
	}

	void applyPack(CPackForClient & pack) override
	{
		if(ready)
		{
			TurnCheckpointServer::applyPack(pack);
			if(dynamic_cast<const PlayerStartsTurn *>(&pack))
				completedEncounter.reset();
		}
		else
			CVCMIServer::applyPack(pack);
	}

	// Dedicated clients join after the initial PlayerStartsTurn packet. The
	// adventure-ready handshake also covers reconnects and checkpoint restores.
	bool usesTurnStartTimerQuery() const override { return false; }

	bool isTurnTimerPaused(const PlayerColor & color) const override
	{
		return !connected(color) || !gh->uiReadyForDialogs.contains(color) || isEncounterPendingFor(color);
	}

	bool controlsNeutralBattles() const override { return true; }

	bool acceptsPlayerSaves() const override { return false; }

	bool acceptsSpectators() const override { return false; }

	bool acceptsRuleVotes() const override { return false; }

	bool isEncounterPendingFor(const PlayerColor & color) const override
	{
		return waitingEncounter && waitingEncounter->attacker == color;
	}

	bool deferAttackWhenAbsent(const PlayerColor & attacker, const PlayerColor & defender,
		const ObjectInstanceID & hero, const int3 & destination) override
	{
		if(!humanSeats.contains(defender) || connected(defender))
			return false;

		// An AI can continue its turn without starting a battle an absent human cannot join.
		if(!humanSeats.contains(attacker))
			return true;

		InfoWindow message;
		message.player = attacker;
		message.text.appendRawString("Attack paused until the defending player reconnects.");
		if(!waitingEncounter)
		{
			std::ostringstream marker;
			marker << "\nGOONK-ENCOUNTER/1 " << static_cast<int>(attacker.getNum())
				<< ' ' << static_cast<int>(defender.getNum()) << ' ' << hero.getNum()
				<< ' ' << destination.x << ' ' << destination.y << ' ' << destination.z;
			if(writeCheckpoint(attacker, marker.str()))
				waitingEncounter = Encounter{attacker, defender, hero, destination};
			else
				message.text = MetaString::createFromRawString("The waiting attack could not be saved. Try again.");
		}
		sendPack(message, connectionFor(attacker));
		return true;
	}

	void onNewConnection(const NetworkConnectionPtr & connection) override
	{
		if(pending.size() >= 16)
		{
			connection->close();
			return;
		}
		pending.emplace(connection, Clock::now() + std::chrono::seconds(8));
	}

	void onTimer() override
	{
		const auto now = Clock::now();
		std::vector<NetworkConnectionPtr> expired;
		for(const auto & [connection, deadline] : pending)
			if(deadline <= now)
				expired.push_back(connection);

		for(const auto & connection : expired)
			connection->close();

		if(waitingEncounter && connected(waitingEncounter->attacker) && connected(waitingEncounter->defender)
			&& gh->uiReadyForDialogs.contains(waitingEncounter->attacker)
			&& gh->uiReadyForDialogs.contains(waitingEncounter->defender))
		{
			const auto encounter = *std::exchange(waitingEncounter, std::nullopt);
			gh->moveHero(encounter.hero, encounter.destination, EMovementMode::STANDARD, false, encounter.attacker);
			completedEncounter = encounter.attacker;
		}
		if(completedEncounter && gh->gameState().currentBattles.empty() && gh->queries->allQueries().empty()
			&& gh->turnOrder->isPlayerMakingTurn(*completedEncounter) && writeCheckpoint(*completedEncounter))
			completedEncounter.reset();

		if(matchFinished() && getState() == EServerState::GAMEPLAY)
			setState(EServerState::SHUTDOWN);

		CVCMIServer::onTimer();
	}

	void onDisconnected(const NetworkConnectionPtr & connection, const std::string &) override
	{
		const bool wasPending = pending.erase(connection) != 0;
		if(const auto seat = authorized.find(connection); seat != authorized.end())
		{
			if(!wasPending && seat->second != PlayerColor::NEUTRAL)
				gh->uiReadyForDialogs.erase(seat->second);
			authorized.erase(seat);
		}
		std::erase_if(activeConnections, [&](const auto & client) { return client->isMyConnection(connection); });
	}

	void onPacketReceived(const NetworkConnectionPtr & connection, const std::vector<std::byte> & message) override
	{
		try
		{
			if(auto ticket = authorized.find(connection); ticket != authorized.end())
			{
				if(pending.contains(connection))
					admit(connection, ticket->second, message);
				else
					CVCMIServer::onPacketReceived(connection, message);
				return;
			}

			if(!pending.contains(connection) || message.size() != gatewayKey.size() + 1)
			{
				connection->close();
				return;
			}

			unsigned difference = 0;
			for(size_t i = 0; i < gatewayKey.size(); ++i)
				difference |= std::to_integer<unsigned>(message[i + 1]) ^ static_cast<unsigned char>(gatewayKey[i]);

			const bool worker = message.front() == std::byte{'A'};
			const PlayerColor color = worker ? PlayerColor::NEUTRAL : PlayerColor(std::to_integer<int>(message.front()) - '0');
			if(difference || (worker ? hostClientId != aiConnection : !humanSeats.contains(color)))
			{
				connection->close();
				return;
			}
			authorized.emplace(connection, color);
		}
		catch(const std::exception & error)
		{
			logNetwork->warn("Closing invalid hosted gameplay connection: %s", error.what());
			connection->close();
		}
	}

	void handleReceivedPack(std::shared_ptr<GameConnection> connection, CPackForLobby & pack) override
	{
		if(dynamic_cast<LobbyClientDisconnected *>(&pack))
			connection->getConnection()->close();
	}

	std::unique_ptr<CPack> readPack(GameConnection & connection, const std::vector<std::byte> & message) const override
	{
		if(message.size() > largestRequest)
			throw std::length_error("Hosted request is too large");
		return connection.retrievePlayerMessage(message);
	}

private:
	void restoreEncounter(const std::set<PlayerColor> & seats)
	{
		const auto file = VCMIDirs::get().userSavePath() / "Hosted-Turn.vsgm1";
		std::ifstream input(file.c_str(), std::ios::binary | std::ios::ate);
		const auto length = std::min<std::streamoff>(input.tellg(), 256);
		if(length < 1)
			throw std::runtime_error("Could not read hosted encounter marker");
		input.seekg(-length, std::ios::end);
		std::string trailer(length, '\0');
		if(!input.read(trailer.data(), length))
			throw std::runtime_error("Could not read hosted encounter marker");
		const std::string prefix = "\nGOONK-ENCOUNTER/1 ";
		const auto marker = trailer.rfind(prefix);
		const auto turn = trailer.rfind("\nGOONK-TURN/1 ");
		if(marker == std::string::npos || turn == std::string::npos || marker > turn)
			return;

		std::istringstream fields(trailer.substr(marker + prefix.size(), turn - marker - prefix.size()));
		int attacker, defender, hero;
		int3 destination;
		if(!(fields >> attacker >> defender >> hero >> destination.x >> destination.y >> destination.z)
			|| fields.peek() != EOF || attacker < 0 || attacker > 7 || defender < 0 || defender > 7
			|| attacker == defender || hero < 0 || !seats.contains(PlayerColor(attacker)) || !seats.contains(PlayerColor(defender))
			|| !gh->gameState().isInTheMap(destination) || !gh->turnOrder->isPlayerMakingTurn(PlayerColor(attacker)))
			throw std::runtime_error("Invalid hosted encounter marker");
		const auto * attackerHero = gh->gameInfo().getHero(ObjectInstanceID(hero));
		if(!attackerHero || attackerHero->getOwner() != PlayerColor(attacker))
			throw std::runtime_error("Hosted encounter attacker does not match the save");
		waitingEncounter = Encounter{PlayerColor(attacker), PlayerColor(defender), ObjectInstanceID(hero), destination};
	}

	void admit(const NetworkConnectionPtr & connection, PlayerColor color, const std::vector<std::byte> & message)
	{
		if(message.size() > 4096 || !gh->gameState().currentBattles.empty())
		{
			if(!gh->gameState().currentBattles.empty())
				logNetwork->info("Hosted join rejected during active battle for seat %d", color.getNum());
			connection->close();
			return;
		}

		auto client = std::make_shared<GameConnection>(connection);
		const auto hello = client->retrieveGreeting(message);
		if(hello->version != ESerializationVersion::CURRENT)
		{
			logNetwork->info("Hosted join rejected for invalid or incompatible hello from seat %d", color.getNum());
			connection->close();
			return;
		}

		// A valid reconnect can replace a socket left open when a phone was suspended.
		const auto previous = std::find_if(authorized.begin(), authorized.end(), [&](const auto & entry)
		{
			return entry.second == color && !pending.contains(entry.first);
		});
		if(previous != authorized.end())
		{
			const auto old = previous->first;
			onDisconnected(old, "Seat reconnected");
			old->close();
			logNetwork->info("Replaced previous hosted connection for seat %d", color.getNum());
		}

		client->connectionID = color == PlayerColor::NEUTRAL ? aiConnection : connectionFor(color);
		client->setCallback(gh->gameInfo());
		hello->clientId = client->connectionID;
		hello->hostClientId = hostClientId;
		hello->mode = EStartMode::LOAD_GAME;
		client->sendPack(*hello);

		LobbyUpdateState statePack;
		statePack.state = static_cast<const LobbyState &>(*this);
		statePack.state.si = std::make_shared<StartInfo>(*si);
		statePack.state.si->mode = EStartMode::LOAD_GAME;
		client->sendPack(statePack);

		LobbyStartGame start;
		start.initializedStartInfo = si;
		start.initializedGameState = gh->gs;
		client->sendPack(start);

		pending.erase(connection);
		activeConnections.push_back(client);
		for(const auto & [seat, player] : si->playerInfos)
		{
			if(!gh->turnOrder->isPlayerMakingTurn(seat))
				continue;
			PlayerStartsTurn turn;
			turn.player = seat;
			client->sendPack(turn);
		}
		logNetwork->info("Hosted player reconnected to seat %d", color.getNum());
	}
};
