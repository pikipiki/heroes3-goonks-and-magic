#pragma once

#include "EraWogOptions.h"
#include "../constants/EntityIdentifiers.h"
#include <iterator>
#include <vector>

namespace era_compat::warfare
{
inline constexpr std::array<SecondarySkill::Type, 3> skills{
	SecondarySkill::ARTILLERY,
	SecondarySkill::BALLISTICS,
	SecondarySkill::FIRST_AID
};

inline bool combines(SecondarySkill skill)
{
	return std::find(skills.begin(), skills.end(), skill.getNum()) != skills.end();
}

template<typename Callback>
bool enabled(const Callback & world)
{
	return era_bridge::wogOptionEnabled(world, era_bridge::WogOption::Warfare, false);
}

inline int mastery(const std::vector<std::pair<SecondarySkill, ui8>> & known)
{
	int result = 0;
	for(const auto & [skill, rank] : known)
		if(combines(skill))
			result = std::max<int>(result, rank);
	return result;
}

inline void consolidate(std::vector<std::pair<SecondarySkill, ui8>> & known)
{
	const auto first = std::find_if(known.begin(), known.end(),
		[](const auto & entry) { return combines(entry.first); });
	if(first == known.end())
		return;

	first->first = SecondarySkill::ARTILLERY;
	first->second = mastery(known);
	known.erase(std::remove_if(std::next(first), known.end(),
		[](const auto & entry) { return combines(entry.first); }), known.end());
}
}
