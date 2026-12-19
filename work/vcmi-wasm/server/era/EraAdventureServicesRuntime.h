#pragma once

#include "../../lib/mapObjectConstructors/AObjectTypeHandler.h"
#include "EraFreelancerDialogs.h"
#include "EraMarketOfTimeRuntime.h"
#include "EraMysteriousDwellingRuntime.h"
#include "EraTrainingSiteRuntime.h"
#include "EraTransformationAltarRuntime.h"

namespace era_compat::adventure_services
{
inline bool visit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	if(freelancers::visit(handler, object, hero) || training_sites::visit(handler, object, hero))
		return true;
	const auto & world = handler.gameInfo();
	if(market_of_time::eligible(world, hero) && market_of_time::isMarket(object))
	{
		market_of_time::visit(handler, hero);
		return true;
	}
	const bool altar = era_bridge::adventure_services::enabled(world, era_bridge::WogOption::TransformationAltar);
	const bool dwelling = era_bridge::adventure_services::enabled(world, era_bridge::WogOption::MysteriousDwelling);
	if(!altar && !dwelling)
		return false;
	const auto key = object.getObjectHandler()->getJsonKey();
	if(altar && key == "wake-of-gods.mapdecorations:zobj014")
	{
		transformation_altar::visit(handler, object, hero);
		return true;
	}
	if(dwelling && key == "wake-of-gods.mapdecorations:zobj001")
	{
		mysterious_dwelling::visit(handler, hero);
		return true;
	}
	return false;
}
}
