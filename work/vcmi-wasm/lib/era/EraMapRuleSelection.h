#pragma once

#include <array>
#include <cstddef>
#include <cstdint>

namespace era_compat::map_rule_selection
{
inline constexpr std::array codes{"111", "112", "113", "114", "115", "116", "117", "118", "119", "120", "121",
								  "122", "123", "124", "125", "126", "127", "128", "129", "130", "239"};

enum class Mode : std::int8_t
{
	Legacy = -1,
	ChooseWithDefaults = 0,
	ChooseWithoutDefaults = 1,
	SelectedRules = 2,
	RandomRules = 3,
	RandomFromSelection = 4,
	Disabled = 5,
};

using Flags = std::array<bool, codes.size()>;

template<typename Draw>
Flags select(Mode mode, const Flags & selected, const Flags & eligible, Draw draw)
{
	Flags result{};
	if(mode == Mode::Disabled)
		return result;
	const bool random = mode == Mode::RandomRules || mode == Mode::RandomFromSelection;
	if(!random)
	{
		for(std::size_t index = 0; index < result.size(); ++index)
			result[index] = selected[index] && eligible[index];
		return result;
	}

	std::array<std::size_t, codes.size()> candidates{};
	std::size_t remaining = 0;
	for(std::size_t index = 0; index < codes.size(); ++index)
		if(eligible[index] && (mode == Mode::RandomRules || selected[index]))
			candidates[remaining++] = index;
	for(int picked = 0; picked < 2 && remaining > 0; ++picked)
	{
		const auto index = remaining > 1 ? draw(remaining) : 0;
		result[candidates[index]] = true;
		candidates[index] = candidates[--remaining];
	}
	return result;
}
}
