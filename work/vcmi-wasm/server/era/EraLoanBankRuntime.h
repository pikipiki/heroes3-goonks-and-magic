#pragma once

#include "../../lib/era/EraLoanBankModel.h"
#include "../../lib/networkPacks/PacksForServer.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"
#include "../CGameHandler.h"

namespace era_compat::loan_bank
{
inline void updateLoan(CGameHandler & handler, PlayerColor player, GameResID resource, int64_t balance, int day, int64_t change)
{
	EraGameplayChange packet;
	packet.system = "loanBank";
	packet.state = state(handler.gameInfo());
	auto & entry = packet.state[std::to_string(player.getNum())];
	entry["resource"].Integer() = resource.getNum();
	entry["balance"].Integer() = balance;
	entry["day"].Integer() = day;
	handler.giveResource(player, resource, static_cast<int32_t>(change));
	handler.sendAndApply(packet);
}

inline bool borrow(CGameHandler & handler, const TradeOnMarketplace & request)
{
	const auto & world = handler.gameInfo();
	const auto * town = world.getTown(request.marketId);
	const auto * player = world.getPlayerState(request.player, false);
	if(!player || !player->isHuman() || !available(world, town, request.player)
		|| loan(world, request.player)["balance"].Integer() > 0
		|| request.r1.size() != 1 || request.r2.size() != 1 || request.val.size() != 1)
		return false;

	const auto resource = request.r1.front().as<GameResID>();
	const int64_t principal = request.val.front();
	if(resource != request.r2.front().as<GameResID>() || principal <= 0 || principal > offerLimit(world, request.player, resource))
		return false;
	updateLoan(handler, request.player, resource, era_bridge::loan_bank::balanceDue(principal), world.getDate(Date::DAY), principal);
	return true;
}

inline void collectPayment(CGameHandler & handler, PlayerColor player)
{
	const auto & world = handler.gameInfo();
	const auto & entry = loan(world, player);
	const auto balance = entry["balance"].Integer();
	const int day = world.getDate(Date::DAY);
	if(!enabled(world) || balance <= 0 || balance > era_bridge::loan_bank::maxDebt || day <= entry["day"].Integer())
		return;

	const GameResID resource(entry["resource"].Integer());
	if(!supportedResource(world, resource))
		return;
	const auto payment = era_bridge::loan_bank::dailyPayment(world.getResource(player, resource), balance);
	updateLoan(handler, player, resource, balance - payment, day, -payment);
}
}
