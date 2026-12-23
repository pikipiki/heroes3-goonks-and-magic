/*
 * IGameServer.h, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#pragma once

#include "../lib/serializer/GameConnectionID.h"

VCMI_LIB_NAMESPACE_BEGIN
class PlayerColor;
class ObjectInstanceID;
class int3;
struct CPackForClient;

VCMI_LIB_NAMESPACE_END

enum class EServerState : ui8
{
	LOBBY,
	GAMEPLAY,
	SHUTDOWN
};

/// Interface through which GameHandler can interact with server that controls it
class IGameServer
{
public:
	virtual ~IGameServer() = default;

	virtual void setState(EServerState value) = 0;
	virtual EServerState getState() const = 0;
	virtual bool isPlayerHost(const PlayerColor & color) const = 0;
	virtual bool hasPlayerAt(PlayerColor player, GameConnectionID connectionID) const = 0;
	virtual bool hasBothPlayersAtSameConnection(PlayerColor left, PlayerColor right) const = 0;
	virtual bool usesTurnStartTimerQuery() const { return true; }
	virtual bool isTurnTimerPaused(const PlayerColor &) const { return false; }
	virtual bool controlsNeutralBattles() const { return false; }
	virtual bool acceptsPlayerSaves() const { return true; }
	virtual bool acceptsSpectators() const { return true; }
	virtual bool acceptsRuleVotes() const { return true; }
	virtual bool isEncounterPendingFor(const PlayerColor &) const { return false; }
	virtual bool deferAttackWhenAbsent(const PlayerColor &, const PlayerColor &, const ObjectInstanceID &, const int3 &) { return false; }
	virtual void applyPack(CPackForClient & pack) = 0;
	virtual void sendPack(CPackForClient & pack, GameConnectionID connectionID) = 0;
};
