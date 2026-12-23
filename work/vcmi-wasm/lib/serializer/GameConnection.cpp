/*
 * GameConnection.cpp, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#include "StdInc.h"
#include "GameConnection.h"

#include "BinaryDeserializer.h"
#include "BinarySerializer.h"

#include "../gameState/CGameState.h"
#include "../networkPacks/NetPacksBase.h"
#include "../networkPacks/PacksForLobby.h"
#include "../network/NetworkInterface.h"

VCMI_LIB_NAMESPACE_BEGIN

class GameConnectionPackWriter final : public IBinaryWriter
{
public:
	std::vector<std::byte> buffer;

	int write(const std::byte * data, unsigned size) final;
};

class GameConnectionPackReader final : public IBinaryReader
{
public:
	const std::vector<std::byte> * buffer = nullptr;
	size_t position = 0;

	int read(std::byte * data, unsigned size) final;
	std::optional<std::size_t> remaining() const final { return buffer ? buffer->size() - position : 0; }
};

int GameConnectionPackWriter::write(const std::byte * data, unsigned size)
{
	buffer.insert(buffer.end(), data, data + size);
	return size;
}

int GameConnectionPackReader::read(std::byte * data, unsigned size)
{
	if (position + size > buffer->size())
		throw std::runtime_error("End of file reached when reading received network pack!");

	std::copy_n(buffer->begin() + position, size, data);
	position += size;
	return size;
}

GameConnection::GameConnection(std::weak_ptr<INetworkConnection> networkConnection)
	: networkConnection(networkConnection)
	, packReader(std::make_unique<GameConnectionPackReader>())
	, packWriter(std::make_unique<GameConnectionPackWriter>())
	, deserializer(std::make_unique<BinaryDeserializer>(packReader.get()))
	, serializer(std::make_unique<BinarySerializer>(packWriter.get()))
{
	assert(networkConnection.lock() != nullptr);

	enterLobbyConnectionMode();
	deserializer->version = ESerializationVersion::CURRENT;
}

GameConnection::~GameConnection() = default;

void GameConnection::sendPack(const CPack & pack)
{
	std::scoped_lock lock(writeMutex);

	auto connectionPtr = networkConnection.lock();

	if (!connectionPtr)
		throw std::runtime_error("Attempt to send packet on a closed connection!");

	packWriter->buffer.clear();
	*serializer & &pack;

	logNetwork->trace("Sending a pack of type %s", typeid(pack).name());

	connectionPtr->sendPacket(packWriter->buffer);
	packWriter->buffer.clear();
	serializer->clear();
}

template<typename Pack>
std::unique_ptr<Pack> GameConnection::retrieve(const std::vector<std::byte> & data)
{
	std::unique_ptr<Pack> result;

	deserializer->clear();
	packReader->buffer = &data;
	packReader->position = 0;

	*deserializer & result;

	if (result == nullptr)
		throw std::runtime_error("Failed to retrieve pack!");

	if (packReader->position != data.size())
		throw std::runtime_error("Failed to retrieve pack! Not all data has been read!");

	auto packRawPtr = result.get();
	logNetwork->trace("Received CPack of type %s", typeid(*packRawPtr).name());
	deserializer->clear();
	return result;
}

std::unique_ptr<CPack> GameConnection::retrievePack(const std::vector<std::byte> & data)
{
	return retrieve<CPack>(data);
}

template<typename Pack, typename... Others>
std::unique_ptr<CPack> GameConnection::retrieveOneOf(const std::vector<std::byte> & data)
{
	try
	{
		return retrieve<Pack>(data);
	}
	catch(const std::bad_cast &)
	{
		if constexpr(sizeof...(Others) == 0)
			throw;
		else
			return retrieveOneOf<Others...>(data);
	}
}

std::unique_ptr<CPack> GameConnection::retrievePlayerMessage(const std::vector<std::byte> & data)
{
	return retrieveOneOf<CPackForServer, LobbyClientDisconnected, LobbySetBattleOnlyModeStartInfo, LobbyRestartGame>(data);
}

std::unique_ptr<LobbyClientConnected> GameConnection::retrieveGreeting(const std::vector<std::byte> & data)
{
	return retrieve<LobbyClientConnected>(data);
}

bool GameConnection::isMyConnection(const std::shared_ptr<INetworkConnection> & otherConnection) const
{
	return otherConnection != nullptr && networkConnection.lock() == otherConnection;
}

std::shared_ptr<INetworkConnection> GameConnection::getConnection()
{
	return networkConnection.lock();
}

void GameConnection::enterLobbyConnectionMode()
{
	deserializer->clear();
	serializer->clear();
}

void GameConnection::setCallback(IGameInfoCallback & cb)
{
	deserializer->cb = &cb;
}

void GameConnection::setSerializationVersion(ESerializationVersion version)
{
	deserializer->version = version;
	serializer->version = version;
}

VCMI_LIB_NAMESPACE_END
