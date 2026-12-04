#include "../../lib/era/EraExperienceHealth.h"
#include "../../lib/era/EraHenchmanBannerRules.h"
#include "../../lib/era/EraHenchmanBannerSourceRows.h"
#include <cassert>

using namespace era_bridge::henchmen;

namespace
{
void checkFrozenBanner()
{
	assert(frozenEnabled(true, true, -1, false));
	assert(!frozenEnabled(true, false, -1, true));
	assert(frozenEnabled(false, false, 1, false));
	assert(!frozenEnabled(false, true, 0, true));
	assert(frozenEnabled(false, false, -1, true));
	assert(!frozenEnabled(false, true, -1, false));
}
void checkExperienceScalarRows()
{
	// These expected values follow the source ApplyMod statements, including
	// its surprising '=' and negative '%' results, rather than VCMI's native
	// banner definitions (which use different constant percentages).
	assert(experienceScalarRow(15, 'H', '%', 10, BannerStyle::HEALTH) == 20);
	assert(experienceScalarRow(15, 'H', '%', 10, BannerStyle::ATTACK) == 17);
	assert(experienceScalarRow(17, 'A', '+', 3, BannerStyle::ATTACK) == 25);
	assert(experienceScalarRow(17, 'D', '-', 3, BannerStyle::DEFENCE) == 13);
	assert(experienceScalarRow(17, 'A', '=', 3, BannerStyle::ATTACK) == 8);
	assert(experienceScalarRow(17, 'm', '%', 0, BannerStyle::DAMAGE) == 18);
	assert(experienceScalarRow(17, 'M', '+', 2, BannerStyle::DAMAGE) == 22);
	assert(experienceScalarRow(7, 'S', '+', 1, BannerStyle::SPEED) == 10);
	assert(experienceScalarRow(10, 'A', '%', -7, BannerStyle::ATTACK) == 11);
	assert(experienceScalarRow(17, 'A', '+', 3, BannerStyle::EXPERIENCE) == 20);
	assert(experienceScalarRow(17, 'A', '+', 3, BannerStyle::NONE) == 20);
}
void checkReducedDefence()
{
	assert(bannerReducedDefence(19, false, '+', 0, BannerStyle::DEFENCE_REDUCTION) == 14);
	assert(bannerReducedDefence(19, true, '+', 30, BannerStyle::DEFENCE_REDUCTION) == 8);
	assert(bannerReducedDefence(100, true, '+', 95, BannerStyle::DEFENCE_REDUCTION) == 0);
	assert(bannerReducedDefence(100, true, '+', -5, BannerStyle::DEFENCE_REDUCTION) == 75);
	assert(bannerReducedDefence(19, false, '+', 0, BannerStyle::HEALTH) == 19);
}
void checkPartialBlockAndRetaliations()
{
	assert(bannerPartialBlockPercent(40, 30, 40, 25, BannerStyle::PARTIAL_BLOCK) == 50);
	assert(bannerPartialBlockPercent(40, 70, 40, 25, BannerStyle::PARTIAL_BLOCK) == 70);
	assert(bannerPartialBlockPercent(40, 70, 41, 25, BannerStyle::PARTIAL_BLOCK) == 50);
	assert(bannerPartialBlockPercent(40, 70, 40, 26, BannerStyle::PARTIAL_BLOCK) == 70);
	assert(bannerPartialBlockPercent(40, 70, 41, 26, BannerStyle::PARTIAL_BLOCK) == 0);
	assert(bannerPartialBlockPercent(0, 70, 1, 25, BannerStyle::PARTIAL_BLOCK) == 50);
	assert(bannerPartialBlockPercent(40, 70, 41, 1, BannerStyle::NONE) == 0);
	assert(bannerRetaliations(1, 2, BannerStyle::RETALIATIONS) == 5);
	assert(bannerRetaliations(1, 2, BannerStyle::NONE) == 3);
}
void checkStackExperienceGain()
{
	const StackExperienceTable table{.rank10 = 10000, .aboveRank10 = 2000, .battleCapPercent = 20, .multiplier = 1000};
	assert(stackExperienceGain(0, 5000, true, table) == 3000);
	assert(stackExperienceGain(0, 100, true, table) == 150);
	assert(stackExperienceGain(11900, 100, true, table) == 12000);
}
void checkInitialBanner()
{
	Settings settings;
	assert(initialBanner(settings) == BannerStyle::NONE);
	settings.freeBanner = true;
	assert(initialBanner(settings) == BannerStyle::HEALTH);
	assert(!bannerWrittenToCampaignIni(BannerStyle::HEALTH, settings));
	assert(!bannerWrittenToCampaignIni(BannerStyle::NONE, settings));
	assert(bannerWrittenToCampaignIni(BannerStyle::ATTACK, settings));
	settings.banner = false;
	assert(initialBanner(settings) == BannerStyle::NONE);
	assert(validBannerStyle(-1) && validBannerStyle(8) && !validBannerStyle(9));
}
void checkSourceAiCreatures()
{
	for(int id : {-1, 122, 124, 126, 128, 145, 146, 147, 148, 149, 160, 163, 174, 191})
		assert(!sourceAiCreatureValid(id));
	for(int id : {0, 121, 123, 125, 127, 129, 144, 150, 159, 164, 173, 192, 362})
		assert(sourceAiCreatureValid(id));
}
void checkSourceExperienceTables()
{
	const auto * peasants = sourceExperienceTable(0);
	assert(peasants && peasants->rank10 == 17500 && peasants->aboveRank10 == 12250);
	assert(peasants->battleCapPercent == 50 && peasants->multiplier == 1000);
	const auto * skeletons = sourceExperienceTable(56);
	assert(skeletons && skeletons->multiplier == 500);
	assert(stackExperienceGain(0, 101, true, *skeletons) == 75);
}
void checkHealthRow(const SourceBannerRow & row)
{
	assert(row.modifier == '%' && row.values.at(0) == 0 && row.values.at(10) == 50);
	assert(experienceScalarRow(51, row.code, row.modifier, row.values.at(0), BannerStyle::HEALTH) == 53);
}
void checkSourceBannerRows()
{
	int healthRows = 0;
	for(const auto & row : sourceBannerRows)
	{
		assert(row.slot >= 0 && row.slot < 14);
		if(row.sourceId == 0 && row.code == 'H')
		{
			++healthRows;
			checkHealthRow(row);
		}
	}
	assert(healthRows == 1);
}
void checkHealthAdapter()
{
	// Cross-check the generic EA arithmetic against the separately attested
	// native health-percent adapter across float32 rounding boundaries.
	for(int base : {1, 51, 127, 999, 10001, 999983, 16777215, 16777216})
		for(int percent = 0; percent <= 255; ++percent)
			assert(experienceScalarRow(base, 'H', '%', percent, BannerStyle::NONE) == era_bridge::sourceExperienceHealth(base, percent));
}
}

int main()
{
	try
	{
		checkFrozenBanner();
		checkExperienceScalarRows();
		checkReducedDefence();
		checkPartialBlockAndRetaliations();
		checkStackExperienceGain();
		checkInitialBanner();
		checkSourceAiCreatures();
		checkSourceExperienceTables();
		checkSourceBannerRows();
		checkHealthAdapter();
	}
	catch(...)
	{
		return 1;
	}
	return 0;
}
