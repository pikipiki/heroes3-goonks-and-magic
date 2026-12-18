#pragma once

#include "EraAdvancedClassesHero.h"
#include "EraAdvancedCommanderClassRules.h"

namespace era_compat::advanced_commander
{
inline const JsonNode & record(const CGHeroInstance & hero)
{
	return advanced_classes::state(*hero.cb)[advanced_classes::heroKey(hero)]["commander"];
}

inline Role role(const CGHeroInstance & hero)
{
	if(!advanced_classes::enabled(*hero.cb))
		return Role::None;
	return static_cast<Role>(record(hero)["role"].Integer());
}

inline std::string name(Role value)
{
	return "tum-era.commander.role." + std::to_string(static_cast<int>(value));
}
}
