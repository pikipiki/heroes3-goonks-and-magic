#pragma once

#include "../entities/ResourceTypeHandler.h"
#include "EraMonsterWeek.h"

namespace era_compat::monster_week
{
inline bool replaceWeekSubject(MetaString & text, const JsonNode & week)
{
	if(!week.isStruct())
		return false;
	if(week["kind"].Integer() == Resource)
	{
		const GameResID id(week["subtype"].Integer());
		text.replaceRawString(id.toResource()->getNameTranslated());
		return true;
	}
	const CreatureID creature(week["subtype"].Integer());
	if(!creature.hasValue())
		return false;
	text.replaceNameSingular(creature);
	return true;
}

inline std::string details(const IGameInfoCallback & world, PlayerColor player)
{
	if(!enabled(world))
		return {};
	const auto & week = state(world);
	if(!week.isStruct())
		return {};
	MetaString text;
	text.appendTextID(week["kind"].Integer() == Resource ? "tum-era.week.resources" : "tum-era.week.creature");
	if(!replaceWeekSubject(text, week))
		return {};
	if(week["predicted"][std::to_string(player.getNum())].Bool())
	{
		MetaString forecast;
		forecast.appendTextID("tum-era.week.next");
		if(replaceWeekSubject(forecast, week["forecast"]))
		{
			text.appendEOL();
			text.appendRawString(forecast.toString());
		}
	}
	return text.toString();
}
}
