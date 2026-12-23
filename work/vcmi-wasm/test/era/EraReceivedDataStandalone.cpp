#include "era/EraReceivedData.h"

#include <cstdlib>
#include <limits>

namespace
{
template<typename Action>
bool refuses(Action action)
{
	try
	{
		action();
		return false;
	}
	catch(const std::logic_error &)
	{
		return true;
	}
}

bool boundsLengths()
{
	using era_bridge::received_data::requireAvailable;
	constexpr auto longest = std::numeric_limits<std::uint32_t>::max();
	return !refuses(
			   []
			   {
				   requireAvailable(4, 4);
			   }
		   )
		&& !refuses(
			[]
			{
				requireAvailable(longest, std::nullopt);
			}
		)
		&& refuses(
			[]
			{
				requireAvailable(5, 4);
			}
		)
		&& refuses(
			[]
			{
				requireAvailable(longest, 4);
			}
		);
}

bool boundsTextReferences()
{
	using era_bridge::received_data::savedStringIndex;
	constexpr auto lowest = std::numeric_limits<std::int32_t>::min();
	return savedStringIndex(-1, 2) == 0 && savedStringIndex(-2, 2) == 1
		&& refuses(
			   []
			   {
				   savedStringIndex(-3, 2);
			   }
		)
		&& refuses(
			   []
			   {
				   savedStringIndex(lowest, 2);
			   }
		)
		&& refuses(
			   []
			   {
				   savedStringIndex(0, 2);
			   }
		);
}

bool boundsAlternatives()
{
	using era_bridge::received_data::alternativeIndex;
	return alternativeIndex(6, 7) == 6
		&& refuses(
			   []
			   {
				   alternativeIndex(7, 7);
			   }
		)
		&& refuses(
			   []
			   {
				   alternativeIndex(-1, 7);
			   }
		);
}

bool boundsIntegers()
{
	using era_bridge::received_data::requireIntegerShift;
	return !refuses(
			   []
			   {
				   requireIntegerShift(63);
			   }
		   )
		&& refuses(
			[]
			{
				requireIntegerShift(70);
			}
		);
}

bool boundsNesting()
{
	using era_bridge::received_data::Nesting;
	std::size_t depth = era_bridge::received_data::deepestNesting - 1;
	const bool lastLevelOpens = !refuses(
		[&depth]
		{
			const Nesting level(depth, true);
		}
	);
	++depth;
	const bool nextLevelRefused = refuses(
		[&depth]
		{
			const Nesting level(depth, true);
		}
	);
	const bool trustedLevelOpens = !refuses(
		[&depth]
		{
			const Nesting level(depth, false);
		}
	);
	return lastLevelOpens && nextLevelRefused && trustedLevelOpens && depth == era_bridge::received_data::deepestNesting;
}
}

int main()
{
	try
	{
		const bool passed = boundsLengths() && boundsTextReferences() && boundsAlternatives() && boundsIntegers() && boundsNesting();
		return passed ? EXIT_SUCCESS : EXIT_FAILURE;
	}
	catch(...)
	{
		return EXIT_FAILURE;
	}
}
