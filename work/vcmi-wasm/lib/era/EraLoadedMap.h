#pragma once

namespace era_bridge::loaded_map
{
template<typename Callback>
bool available(const Callback * callback)
{
	return callback && callback->gameState().hasMap();
}
}
