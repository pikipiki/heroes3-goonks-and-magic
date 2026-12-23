/*
 * HostedBattleServer.h, part of VCMI engine
 *
 * License: GNU General Public License v2.0 or later
 */

#pragma once

#include <ranges>

#include "BattleJournal.h"
#include "BattleRecording.h"
#include "TurnCheckpointServer.h"

#include "../lib/battle/BattleInfo.h"
#include "../lib/CStack.h"
#include "../lib/GameLibrary.h"
#include "../lib/mapObjects/CGHeroInstance.h"
#include "../lib/network/NetworkInterface.h"
#include "../lib/networkPacks/PacksForClientBattle.h"
#include "../lib/networkPacks/PacksForLobby.h"
#include "../lib/networkPacks/PacksForServer.h"
#include "../lib/serializer/BinarySerializer.h"
#include "../lib/serializer/GameConnection.h"
#include "../server/queries/CQuery.h"
#include "../server/queries/QueriesProcessor.h"

class HostedBattleServer : public TurnCheckpointServer
{
	using Clock = std::chrono::steady_clock;

	class MessageCapture final : public INetworkConnection
	{
	public:
		hosted_battle::Message message;

		void sendPacket(const hosted_battle::Message & sent) override { message = sent; }
		void setAsyncWritesEnabled(bool) override {}
		void close() override {}
	};

	class Fingerprint final : public IBinaryWriter
	{
		uint64_t value = 14695981039346656037U;

	public:
		int write(const std::byte * data, unsigned size) override
		{
			for(unsigned index = 0; index < size; ++index)
				value = (value ^ std::to_integer<uint64_t>(data[index])) * 1099511628211U;
			return static_cast<int>(size);
		}

		std::string text() const { return std::to_string(value); }
	};

	std::unique_ptr<hosted_battle::Recording> recording;
	std::optional<hosted_battle::Journal> journal;
	bool fought = false;
	bool resuming = false;
	bool fightAgainOffered = false;

protected:
	bool ready = false;
	std::set<PlayerColor> humanSeats;

	using TurnCheckpointServer::TurnCheckpointServer;

	static GameConnectionID connectionFor(PlayerColor color)
	{
		return vstd::next(GameConnectionID::FIRST_CONNECTION, color.getNum());
	}

	bool isResumingBattle() const { return resuming; }

	bool canJoin() const { return gh->gameState().currentBattles.empty() || recording; }

	bool sendBattleSoFar(GameConnection & client, PlayerColor reader)
	{
		if(!recording)
			return false;
		if(gh->gameState().getBattle(reader))
			fightAgainOffered = false;
		const auto began = Clock::now();
		const auto messages = recording->messages();
		const auto start = unpacked(messages.front(), gh->gameInfo());
		client.sendPack(*start);
		const auto mirror = dynamic_cast<LobbyStartGame &>(*start).initializedGameState;
		mirror->preInit(LIBRARY);
		mirror->updateOnLoad(*si);
		for(const auto & message : messages | std::views::drop(1))
		{
			const auto pack = unpacked(message, *mirror);
			client.sendPack(*pack);
			mirror->apply(dynamic_cast<CPackForClient &>(*pack));
		}
		mirror->currentBattles.clear();
		logNetwork->info("Sent the battle in progress in %d messages and %d ms", messages.size(), elapsed(began));
		return true;
	}

	void recordBattle(CPackForClient & pack)
	{
		if(auto * start = dynamic_cast<BattleStart *>(&pack); start && gh->gameState().currentBattles.empty())
			beginRecording(*start);
		else if(recording)
			continueRecording(pack);
	}

	void forgetEndedBattle()
	{
		if(gh->gameState().currentBattles.empty())
			recording.reset();
	}

	std::optional<size_t> ordersWritten() const
	{
		return journal ? std::optional(journal->orders.size()) : std::nullopt;
	}

	void writeOrder(hosted_battle::Order order)
	{
		journal->orders.push_back(std::move(order));
		if(journal->size() <= hosted_battle::Journal::largest)
			return;
		logGlobal->warn("The battle journal is full. A server restart resumes from the last checkpoint.");
		journal.reset();
	}

	void settleJournal()
	{
		if(!journal || resuming || !gh->gameState().currentBattles.empty() || !gh->queries->allQueries().empty())
			return;
		const PlayerColor seat(journal->step.seat);
		journal.reset();
		if(fought && gh->turnOrder->isPlayerMakingTurn(seat))
			writeCheckpoint(seat);
	}

	void publishJournal()
	{
		if(!journal || !fought || resuming)
			return;
		journal->situation = situation();
		const auto staging = savePath("Hosted-Turn.tmp");
		try
		{
			boost::filesystem::copy_file(savePath("Hosted-Battle.tmp"), staging, boost::filesystem::copy_options::overwrite_existing);
			publishCheckpoint(staging, PlayerColor(journal->step.seat), journal->encode());
			logGlobal->info("Saved the battle in progress with %d orders", journal->orders.size());
		}
		catch(const std::exception & error)
		{
			logGlobal->error("Could not save the battle in progress: %s", error.what());
		}
	}

	std::optional<hosted_battle::Journal> savedJournal() const
	{
		std::ifstream input(savePath("Hosted-Turn.vsgm1").c_str(), std::ios::binary);
		const std::string saved{std::istreambuf_iterator<char>(input), {}};
		return hosted_battle::Journal::decode(saved);
	}

	void resumeBattle(const hosted_battle::Journal & saved)
	{
		const PlayerColor seat(saved.step.seat);
		const ObjectInstanceID heroId(saved.step.hero);
		const int3 destination(saved.step.x, saved.step.y, saved.step.z);
		const auto * hero = gh->gameInfo().getHero(heroId);
		if(!humanSeats.contains(seat) || !hero || hero->getOwner() != seat || !gh->gameState().isInTheMap(destination))
			throw std::runtime_error("Invalid hosted battle marker");

		resuming = true;
		gh->gs->nextBattleID = BattleID(saved.step.battle);
		gh->moveHero(heroId, destination, EMovementMode::STANDARD, saved.step.transit != 0, seat);
		for(const auto & order : saved.orders)
			obey(order);
		resuming = false;
		if(situation() == saved.situation)
			logGlobal->info("Resumed the battle after %d orders", saved.orders.size());
		else
			logGlobal->error("The resumed battle differs from the saved one after %d orders", saved.orders.size());
	}

public:
	void handlePlayerRequest(GameConnectionID client, CPackForServer & pack) override
	{
		const auto before = dynamic_cast<const AdvInterfaceReady *>(&pack) ? std::nullopt : ordersWritten();
		hosted_battle::Order order{static_cast<int>(client), before ? packed(pack) : hosted_battle::Message{}};
		TurnCheckpointServer::handlePlayerRequest(client, pack);
		if(before && before == ordersWritten())
			writeOrder(std::move(order));
		settleJournal();
	}

	bool allowsBattleReplay() const override { return fightAgainOffered; }

	void beforeHeroStep(const PlayerColor & seat, const ObjectInstanceID & hero, const int3 & destination, bool transit, bool mayFight) override
	{
		journal.reset();
		fought = false;
		if(!mayFight || !ready || !humanSeats.contains(seat) || !gh->queries->allQueries().empty() || !gh->gameState().currentBattles.empty())
			return;
		const auto began = Clock::now();
		try
		{
			saveState(savePath("Hosted-Battle.tmp"));
			const auto battle = gh->gameState().nextBattleID.getNum();
			journal = hosted_battle::Journal{{seat.getNum(), hero.getNum(), destination.x, destination.y, destination.z, transit, battle}, {}, {}};
			logGlobal->info("Saved the state before a possible battle in %d ms", elapsed(began));
		}
		catch(const std::exception & error)
		{
			logGlobal->error("Could not save the state before a battle: %s", error.what());
		}
	}

private:
	static int64_t elapsed(const Clock::time_point & began)
	{
		return std::chrono::duration_cast<std::chrono::milliseconds>(Clock::now() - began).count();
	}

	static hosted_battle::Message packed(const CPack & pack)
	{
		const auto capture = std::make_shared<MessageCapture>();
		GameConnection(capture).sendPack(pack);
		return std::move(capture->message);
	}

	static std::unique_ptr<CPack> unpacked(const hosted_battle::Message & message, IGameInfoCallback & objects)
	{
		const auto capture = std::make_shared<MessageCapture>();
		GameConnection reader(capture);
		reader.setCallback(objects);
		return reader.retrievePack(message);
	}

	void beginRecording(BattleStart & start)
	{
		recording.reset();
		fought = true;
		auto & info = *start.info;
		const auto sides = {info.getSide(BattleSide::ATTACKER).color, info.getSide(BattleSide::DEFENDER).color};
		if(std::none_of(sides.begin(), sides.end(), [this](const auto & color) { return humanSeats.contains(color); }))
			return;

		const auto began = Clock::now();
		recording = std::make_unique<hosted_battle::Recording>();
		LobbyStartGame state;
		state.initializedStartInfo = si;
		state.initializedGameState = gh->gs;
		auto message = packed(state);
		const auto size = message.size();
		recording->add(std::move(message));
		for(const auto & [seat, player] : si->playerInfos)
		{
			PlayerStartsTurn turn;
			turn.player = seat;
			if(gh->turnOrder->isPlayerMakingTurn(seat))
				recording->add(packed(turn));
		}

		fightAgainOffered = std::exchange(info.replayAllowed, false);
		auto current = packed(start);
		const auto distance = std::exchange(info.tacticDistance, 0);
		recording->begin({std::move(current), packed(start)}, distance != 0);
		info.tacticDistance = distance;
		info.replayAllowed = fightAgainOffered;
		logGlobal->info("Recorded the state at the start of a battle: %d bytes in %d ms", size, elapsed(began));
	}

	void continueRecording(CPackForClient & pack)
	{
		if(const auto * turn = dynamic_cast<const BattleSetActiveStack *>(&pack))
			recordTurn(*turn);
		else if(const auto * action = dynamic_cast<const StartAction *>(&pack))
			recordAction(*action);
		else if(const auto * query = dynamic_cast<const Query *>(&pack))
			recording->ask({packed(pack), settled(*query)}, [this, id = query->queryID]() { return gh->queries->getQuery(id) != nullptr; });
		else
			recording->add(packed(pack));
	}

	void recordTurn(const BattleSetActiveStack & turn)
	{
		auto shown = turn;
		if(turn.reason == BattleUnitTurnReason::TURN_QUEUE || turn.reason == BattleUnitTurnReason::HERO_SPELLCAST)
			shown.reason = BattleUnitTurnReason::AUTOMATIC_ACTION;
		recording->giveTurn({packed(turn), packed(shown)});
	}

	void recordAction(const StartAction & action)
	{
		recording->turnTaken();
		if(action.ba.actionType == EActionType::END_TACTIC_PHASE)
			recording->deploymentEnded();
		recording->add(packed(action));
	}

	static hosted_battle::Message settled(const Query & query)
	{
		if(const auto * result = dynamic_cast<const BattleResult *>(&query))
		{
			auto shown = *result;
			shown.queryID = QueryID::NONE;
			return packed(shown);
		}
		if(const auto * level = dynamic_cast<const HeroLevelUp *>(&query))
			return withoutReader(*level);
		if(const auto * level = dynamic_cast<const CommanderLevelUp *>(&query))
			return withoutReader(*level);
		return {};
	}

	template<typename Question>
	static hosted_battle::Message withoutReader(Question question)
	{
		question.player = PlayerColor::CANNOT_DETERMINE;
		return packed(question);
	}

	std::string situation() const
	{
		Fingerprint fingerprint;
		BinarySerializer state(&fingerprint);
		state & *gh->randomizer;
		for(const auto & battle : gh->gameState().currentBattles)
		{
			state & battle->activeStack;
			for(const auto & stack : battle->stacks)
			{
				const std::array<int64_t, 4> unit{stack->unitId(), stack->getCount(), stack->getAvailableHealth(), stack->getPosition().toInt()};
				for(const auto part : unit)
					state & part;
			}
		}
		return fingerprint.text();
	}

	void obey(const hosted_battle::Order & order)
	{
		const auto pack = unpacked(order.message, gh->gameInfo());
		if(auto * request = dynamic_cast<CPackForServer *>(pack.get()))
			handlePlayerRequest(static_cast<GameConnectionID>(order.client), *request);
	}
};
