#pragma once

#include "../StartInfo.h"
#include "EraWogOptions.h"

namespace era_bridge
{
template<typename Callback>
bool classicWogOptionEnabled(const Callback & callback, WogOption option)
{
	const auto * start = callback.getStartInfo();
	return start && start->mode != EStartMode::CAMPAIGN && wogOptionEnabled(callback, option, false);
}
}
