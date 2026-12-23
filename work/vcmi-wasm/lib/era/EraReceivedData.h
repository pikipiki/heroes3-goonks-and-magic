#pragma once

#include <cstddef>
#include <cstdint>
#include <optional>
#include <stdexcept>

namespace era_bridge::received_data
{
inline constexpr std::size_t deepestNesting = 256;
inline constexpr unsigned widestShift = 63;

constexpr void requireAvailable(std::uint32_t length, const std::optional<std::size_t> & available)
{
	if(available && length > *available)
		throw std::length_error("Announced length exceeds the received data");
}

constexpr std::size_t savedStringIndex(std::int64_t reference, std::size_t known)
{
	const auto index = static_cast<std::size_t>(-(reference + 1));
	if(reference >= 0 || index >= known)
		throw std::out_of_range("Unknown text reference");
	return index;
}

constexpr std::size_t alternativeIndex(std::int32_t which, std::size_t count)
{
	if(which < 0 || static_cast<std::size_t>(which) >= count)
		throw std::out_of_range("Unknown data alternative");
	return static_cast<std::size_t>(which);
}

constexpr void requireIntegerShift(unsigned shift)
{
	if(shift > widestShift)
		throw std::out_of_range("Encoded integer is too long");
}

class Nesting
{
	std::size_t & depth;

public:
	Nesting(std::size_t & depth, bool limited) : depth(depth)
	{
		if(limited && depth >= deepestNesting)
			throw std::length_error("Received data is nested too deeply");
		++depth;
	}

	~Nesting()
	{
		--depth;
	}

	Nesting(const Nesting &) = delete;
	Nesting(Nesting &&) = delete;
	Nesting & operator=(const Nesting &) = delete;
	Nesting & operator=(Nesting &&) = delete;
};
}
