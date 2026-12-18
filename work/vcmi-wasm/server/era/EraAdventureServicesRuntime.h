#pragma once

#include "EraFreelancerDialogs.h"
#include "EraMysteriousDwellingRuntime.h"
#include "EraTransformationAltarRuntime.h"
#include "../../lib/mapObjectConstructors/AObjectTypeHandler.h"

namespace era_compat::adventure_services
{
inline bool visit(CGameHandler & handler, const CGObjectInstance & object, const CGHeroInstance & hero)
{
	if(freelancers::visit(handler, object, hero))
		return true;
	const auto & world = handler.gameInfo();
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
