#include "era/EraLoadedMap.h"

#include <cstdlib>

namespace
{
struct FakeGameState
{
	bool loaded = false;

	[[nodiscard]] bool hasMap() const
	{
		return loaded;
	}
};

struct FakeCallback
{
	FakeGameState state;

	[[nodiscard]] const FakeGameState & gameState() const
	{
		return state;
	}
};
}

int main()
{
	const FakeCallback whileLoading{.state = {.loaded = false}};
	const FakeCallback afterLoading{.state = {.loaded = true}};
	const FakeCallback * const missing = nullptr;
	const bool passed =
		!era_bridge::loaded_map::available(missing) && !era_bridge::loaded_map::available(&whileLoading) && era_bridge::loaded_map::available(&afterLoading);
	return passed ? EXIT_SUCCESS : EXIT_FAILURE;
}
