#include "../../serverapp/BattleJournal.h"

#undef NDEBUG
#include <cassert>

using namespace hosted_battle;

static Journal journal()
{
	return {{1, 42, 7, 8, 1, 0, 3}, "3:12:900", {{1, {std::byte{0}, std::byte{255}}}, {9, {std::byte{10}}}}};
}

static const std::string turn = "\nGOONK-TURN/1 1 6\n";

static void survivesTheSavedFile()
{
	const auto read = Journal::decode("saved state" + journal().encode() + turn);
	assert(read == journal());
	assert(read->size() == 3);
}

static void ignoresOrdinaryCheckpoints()
{
	assert(!Journal::decode("saved state" + turn));
	assert(!Journal::decode(journal().encode()));
	assert(!Journal::decode(journal().encode() + "\nother" + turn));
}

static void rejectsDamagedOrders()
{
	auto text = journal().encode();
	assert(!Journal::decode(text + " 1" + turn));
	assert(!Journal::decode(text.substr(0, text.size() - 1) + turn));
	text.back() = 'z';
	assert(!Journal::decode(text + turn));
}

static void keepsPlayerTextOutOfTheMarkers()
{
	auto forged = journal();
	const std::string text = "\nGOONK-TURN/1 0 1\n";
	for(const char symbol : text)
		forged.orders.front().message.push_back(static_cast<std::byte>(symbol));
	const auto encoded = forged.encode();
	assert(encoded.find("GOONK-TURN") == std::string::npos);
	assert(Journal::decode(encoded + turn) == forged);
}

int main()
{
	survivesTheSavedFile();
	ignoresOrdinaryCheckpoints();
	rejectsDamagedOrders();
	keepsPlayerTextOutOfTheMarkers();
}
