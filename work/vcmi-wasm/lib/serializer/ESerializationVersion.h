/*
 * ESerializationVersion.h, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#pragma once

/// This enumeration controls save compatibility support.
/// - 'MINIMAL' represents the oldest supported version counter. A saved game can be loaded if its version is at least 'MINIMAL'.
/// - 'CURRENT' represents the current save version. Saved games are created using the 'CURRENT' version.
///
/// To make a save-breaking change:
/// - change 'MINIMAL' to a value higher than 'CURRENT'
/// - remove all keys in enumeration between 'MINIMAL' and 'CURRENT' as well as all their usage (will be detected by compiler)
/// - change 'CURRENT' to 'CURRENT = MINIMAL'
///
/// To make a non-breaking change:
/// - add new enumeration value before 'CURRENT'
/// - change 'CURRENT' to 'CURRENT = NEW_TEST_KEY'.
///
/// To check for version in serialize() call use form
/// if (h.hasFeature(Handler::Version::NEW_TEST_KEY))
///     h & newKey; // loading/saving save of a new version
/// else
///     newKey = saneDefaultValue; // loading of old save
enum class ESerializationVersion : int32_t
{
	NONE = 0,

	RELEASE_160 = 873,
	MINIMAL = RELEASE_160,

	MAP_HEADER_DISPOSED_HEROES, // map header contains disposed heroes list
	NO_RAW_POINTERS_IN_SERIALIZER, // large rework that removed all non-owning pointers from serializer
	STACK_INSTANCE_EXPERIENCE_FIX, // stack experience is stored as total, not as average
	STACK_INSTANCE_ARMY_FIX, // remove serialization of army that owns stack instance
	STORE_UID_COUNTER_IN_CMAP,  // fix crash caused by conflicting instanceName after loading game
	REWARDABLE_EXTENSIONS, // new functionality for rewardable objects
	FLAGGABLE_BONUS_SYSTEM_NODE, // flaggable objects now contain bonus system node
	RANDOMIZATION_REWORK, // random rolls logic has been moved to server
	CUSTOM_BONUS_ICONS, // support for custom icons in bonuses
	SERVER_STATISTICS, // statistics now only saved on server
	OPPOSITE_SIDE_LIMITER_OWNER, // opposite side limiter no longer stores owner in itself
	UNIVERSITY_CONFIG, // town university is configurable
	CAMPAIGN_BONUSES, // new format for scenario bonuses in campaigns
	BONUS_HIDDEN, // hidden bonus
	MORE_MAP_LAYERS, // more map layers
	CONFIGURABLE_RESOURCES, // configurable resources
	CUSTOM_NAMES, // custom names
	BATTLE_ONLY, // battle only mode
	CAMPAIGN_VIDEO, // second video for prolog/epilog in campaigns
	HOTA_MAP_STACK_COUNT, // support Hota 1.7 stack count feature
	HOTA_MAP_FORMAT_EXTENSIONS, // support multiple Hota 1.7 map format features
	SPELL_RESEARCH_IMPROVEMENTS, // support counting past spell rerolls
	NAME_MAP_LAYERS, // name map layers
	HOTA_MAP_FORMAT_EXTENSIONS_2, // more Hota 1.7 map format features
	TIMER_MOVEMENT_POINTS, // movement points for timer
	DISABLE_TACTICS, // disable tactics
	REWARDABLE_EXTENSIONS_2, // movement points limiter for rewardables
	BONUS_TRIGGER, // bonus that allows triggered effects in combat
	GOONK_WOG_OPTIONS, // per-game, map-inheriting WoG options
	GOONK_SOURCE_CAMPAIGNS, // persisted source scenario scripts and continuations

	GOONK_CAMPAIGN_CARRYOVER, // campaign-scoped original ERM persistent variables
	GOONK_CAMPAIGN_TERRAIN, // original scripted tile masks and suspended object masks
	GOONK_CAMPAIGN_WORLD, // replicated campaign world rules independent of VM continuations
	GOONK_HENCHMEN, // independent hero-owned companions, experience and revival state
	GOONK_ERA_GAMEPLAY, // replicated state for standalone ERA gameplay systems

	GOONK_WOG_OPTIONS_EXTENDED, // append per-game mithril choice without changing old six-byte saves

	GOONK_HENCHMAN_BATTLE_EXPERIENCE, // capture source hero XP at companion placement

	GOONK_WOG_OPTION_CATALOGUE, // length-prefixed native WoG choices, including map rules

	GOONK_WOG_ARMY_GROWTH, // new native map-rule capability and fourteen-choice peers
	GOONK_WOG_TOWN_GRAILS, // one-time source map rule and fifteen-choice peers

	GOONK_WOG_MONTHLY_VISITS, // bounded monthly source hero visit reset, sixteen choices
	GOONK_ERA3_QUICK_LOCALS, // persisted caller quick-register snapshots before FU copy-out

	GOONK_WOG_EXTRA_DWELLING_CREATURES, // source rule117 and seventeen-choice peers
	GOONK_WOG_GROUNDED_FLIERS, // source rule111 and eighteen-choice peers
	GOONK_WOG_INVERTED_SPEEDS, // source rule112 and nineteen-choice peers
	GOONK_MITHRIL_SOURCE_DWELLINGS, // source MA:L eligibility and dwelling prices
	GOONK_ERA3_STRING_LOCALS, // scoped negative z banks and suspended caller strings
	GOONK_ERA3_STRING_RECEIVERS, // native receiver and numeric dialog access to local z banks
	GOONK_ERA3_RANDOM_RANGES, // ERA3 VR:R explicit inclusive integer bounds
	GOONK_MITHRIL_WEEKLY_SITES, // source171 weekly site rewards and twenty-choice peers
	GOONK_MITHRIL_RESOURCE_REPLACEMENT, // source170 first-map resource/campfire pass, twenty-one choices
	GOONK_MITHRIL_DISPLAY, // source149 frozen information choice, twenty-two choices
	GOONK_ERA_CREATURE_LEVELS, // map-local source MA:L reads/writes and mithril dwelling prices
	GOONK_WOG_FORTLESS_TOWNS, // source131/144 first-map fortifications, twenty-four choices
	GOONK_ERA_TILE_PROPERTIES, // coordinate-backed source PO:N nibble and indirect selectors
	GOONK_WOG_DOUBLE_ARTIFACTS, // source119 pickup, tile marks and twenty-five choices
	GOONK_MITHRIL_MINE_TILES, // source42/77 mine upgrades share PO:N and migrate older saves
	GOONK_MITHRIL_SITE_TILES, // source42 mill and university upgrades share PO:N
	GOONK_ERA_CREATURE_COST_ALIAS, // original MA:C7 / MA:F fight-value queries
	GOONK_WOG_HALF_PRICES, // map-local creature prices and twenty-six choices

	GOONK_WOG_EIGHTH_UPGRADES, // exact source125 transformations and twenty-seven choices

	GOONK_WOG_NO_SHOOTING, // source129 flags, XP suppression and twenty-eight choices

	GOONK_WOG_PERPETUAL_DARKNESS, // source120 fog and twenty-nine choices

	GOONK_WOG_LEVEL_ARTIFACTS, // source126 rewards and shared artifact pool

	GOONK_WOG_TOWN_BANNERS, // source239 guardians and thirty-one choices

	GOONK_ERA_TEMPORARY_ARMIES, // off-map scripted battle armies and replicated lifetime

	GOONK_WOG_ROGUE_AMBUSH, // source127 visit lifecycle and thirty-two choices
    GOONK_ERA_COMMANDER_EXPERIENCE_WORD, // original commander XP and hero baseline
    GOONK_ERA_COMMANDER_CHOICES, // saved commander choices without replaying the acquired level
    GOONK_WOG_WAR_MACHINE_SKILLS,
    GOONK_WOG_HENCHMEN_OPTION,
    GOONK_WOG_WAR_MACHINE_UPGRADES,
    GOONK_WOG_ADVENTURE_RULES,
    GOONK_WOG_COMMANDER_SANCTUARY,
    GOONK_WOG_LOAN_BANK,
    GOONK_WOG_CASTLE_UPGRADES,
    GOONK_WOG_FIRST_AID_MAGIC,
    GOONK_WOG_WARFARE,
    GOONK_WOG_WAR_MACHINE_FLEETS,
    GOONK_WOG_COMMANDER_HUTS,
    GOONK_WOG_ENHANCED_COMMANDERS,
    GOONK_WOG_COMMANDER_CLASS_CHOICE,
    GOONK_WOG_COMMANDER_ARTIFACTS,
    GOONK_WOG_ADVENTURE_SERVICES,
    GOONK_WOG_SECONDARY_STATS,
    GOONK_WOG_SECONDARY_EFFECTS,
    GOONK_WOG_MONSTER_WEEKS,
    GOONK_WOG_HERO_SPECIALIZATIONS,
    GOONK_WOG_SPELL_TRAINING,
    GOONK_WOG_MAP_RULE_MODES,
    GOONK_WOG_ERA_SCRIPTS,

	RELEASE_170 = HOTA_MAP_STACK_COUNT,

	CURRENT = GOONK_WOG_ERA_SCRIPTS,
};

static_assert(ESerializationVersion::MINIMAL <= ESerializationVersion::CURRENT, "Invalid serialization version definition!");
