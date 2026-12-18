#pragma once

#include <algorithm>
#include <cstdint>

namespace era_bridge::loan_bank
{
inline constexpr int64_t maxDebt = (int64_t{1} << 24) - 1;

inline constexpr int64_t principalLimit(int day, bool gold)
{
	const int64_t days = std::max(1, day);
	const int64_t sourceLimit = gold ? (days + 49) * 100 : days / 14 + 5;
	return std::min(sourceLimit, maxDebt * 100 / 130);
}

inline constexpr int64_t balanceDue(int64_t principal)
{
	return principal + principal * 30 / 100;
}

inline constexpr int64_t dailyPayment(int64_t available, int64_t debt)
{
	return std::min(std::max<int64_t>(0, available) / 2, debt);
}
}
