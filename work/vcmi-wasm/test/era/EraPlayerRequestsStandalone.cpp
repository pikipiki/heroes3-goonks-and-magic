#include "era/EraPlayerRequests.h"

#include <cstdint>
#include <cstdlib>
#include <vector>

namespace
{
using era_bridge::player_requests::staysInFolder;
using era_bridge::player_requests::tradeIsComplete;
using Amounts = std::vector<std::uint32_t>;

bool checksTrades()
{
	const Amounts none;
	const Amounts one{5};
	const Amounts oversized{4000000000U};
	return tradeIsComplete({.wanted = true, .amounts = true}, 1, 1, one) && tradeIsComplete({}, 3, 0, none)
		&& !tradeIsComplete({.wanted = true, .amounts = true}, 2, 2, one) && !tradeIsComplete({.wanted = true}, 2, 1, none)
		&& !tradeIsComplete({.amounts = true}, 1, 0, none) && !tradeIsComplete({.amounts = true}, 1, 0, oversized);
}

bool keepsFilesInFolder()
{
	return staysInFolder("Saves/Goonk-auto.vsgm1") && staysInFolder("Saves/one..two.vsgm1") && staysInFolder("config/settings.json") && !staysInFolder("")
		&& !staysInFolder("/Saves/one") && !staysInFolder("Saves/../one") && !staysInFolder("Saves\\..\\one") && !staysInFolder("..")
		&& !staysInFolder("C:/one");
}
}

int main()
{
	try
	{
		return checksTrades() && keepsFilesInFolder() ? EXIT_SUCCESS : EXIT_FAILURE;
	}
	catch(...)
	{
		return EXIT_FAILURE;
	}
}
