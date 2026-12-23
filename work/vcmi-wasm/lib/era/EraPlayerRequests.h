#pragma once

#include <algorithm>
#include <cstddef>
#include <limits>
#include <string_view>

namespace era_bridge::player_requests
{
struct TradeNeeds
{
	bool wanted = false;
	bool amounts = false;
};

template<typename Amounts>
bool tradeIsComplete(TradeNeeds needs, std::size_t offered, std::size_t wanted, const Amounts & amounts)
{
	constexpr auto largest = std::numeric_limits<int>::max();
	return (!needs.wanted || wanted >= offered) && (!needs.amounts || amounts.size() >= offered)
		&& std::ranges::all_of(
			   amounts,
			   [](auto amount)
			   {
				   return amount <= largest;
			   }
		);
}

constexpr bool staysInFolder(std::string_view name)
{
	constexpr std::string_view separators = "/\\";
	if(name.empty() || separators.find(name.front()) != std::string_view::npos || name.find(':') != std::string_view::npos)
		return false;
	while(true)
	{
		const auto end = name.find_first_of(separators);
		if(name.substr(0, end) == "..")
			return false;
		if(end == std::string_view::npos)
			return true;
		name.remove_prefix(end + 1);
	}
}
}
