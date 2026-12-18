#pragma once
#include "../../lib/CPlayerState.h"
#include "../../lib/IGameSettings.h"
#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/mapObjects/CGHeroInstance.h"
#include "../../lib/mapObjects/army/CCommanderInstance.h"
#include "../../lib/networkPacks/PacksForClient.h"
#include "../CGameHandler.h"
#include "../queries/CQuery.h"
#include "../queries/QueriesProcessor.h"

namespace era_compat::commander_sanctuary
{
inline void revive(CGameHandler & handler, ObjectInstanceID heroId)
{
	SetCommanderProperty packet;
	packet.heroid = heroId;
	packet.which = SetCommanderProperty::ALIVE;
	packet.amount = 1;
	handler.sendAndApply(packet);
}

inline void afterVisit(CGameHandler & handler, const CGHeroInstance & hero, ObjectInstanceID sanctuaryId)
{
	const auto & world = handler.gameInfo();
	if (!map_rules::state(world)["rules"]["76"].Bool()
		|| !world.getSettings().getBoolean(EGameSettings::MODULE_COMMANDERS)
		|| !hero.getCommander() || hero.getCommander()->alive)
		return;

	const auto player = hero.getOwner();
	const auto * owner = world.getPlayerState(player, false);
	if (!owner)
		return;
	if (!owner->isHuman())
	{
		revive(handler, hero.id);
		return;
	}

	constexpr int donation = 2;
	const GameResID resource(handler.getRandomGenerator().nextInt(0, 1) == 0 ? GameResID::CRYSTAL : GameResID::GEMS);
	const auto heroId = hero.id;
	auto query = std::make_shared<CGenericQuery>(&handler, player,
		[&handler, heroId, sanctuaryId, player, resource](std::optional<int32_t> reply)
		{
			const auto * current = handler.gameInfo().getHero(heroId);
			const auto * sanctuary = handler.gameInfo().getObj(sanctuaryId);
			if (reply.value_or(0) != 1 || !current || current->getOwner() != player || !sanctuary
				|| sanctuary->ID != Obj::SANCTUARY || !current->getCommander() || current->getCommander()->alive)
				return;

			if (handler.gameInfo().getPlayerState(player)->resources[resource] < donation)
			{
				InfoWindow notice;
				notice.player = player;
				notice.text.appendTextID("tum-era.commander.sanctuary.insufficientResources");
				handler.showInfoDialog(&notice);
				return;
			}

			handler.giveResource(player, resource, -donation);
			revive(handler, heroId);
		});
	handler.queries->addQuery(query);
	BlockingDialog offer(true, false);
	offer.player = player;
	offer.queryID = query->queryID;
	offer.text.appendTextID("tum-era.commander.sanctuary.offer");
	offer.components.emplace_back(ComponentType::CREATURE, hero.getCommander()->getId(), 1);
	offer.components.emplace_back(ComponentType::RESOURCE, resource, donation);
	handler.sendAndApply(offer);
}
}
