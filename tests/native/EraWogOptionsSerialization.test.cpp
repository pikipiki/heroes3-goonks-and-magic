// Exercise the production serializer with byte boundaries and a following
// sentinel; historical layouts must not consume the next old field.
#define VCMI_LIB_NAMESPACE_BEGIN
#define VCMI_LIB_NAMESPACE_END
#define DLL_LINKAGE
#include "../../work/vcmi-wasm/lib/ExtraOptionsInfo.h"
#include "../../work/vcmi-wasm/lib/serializer/ESerializationVersion.h"
#include <cassert>
#include <vector>
struct Bytes
{
    using Version=ESerializationVersion;
    bool saving;
    Version version;
    std::vector<int8_t> bytes;
    std::size_t cursor=0;
    bool hasFeature(Version v)const{return version>=v;}
    template<class T>Bytes & operator&(T & value)
    {
        if(saving)bytes.push_back(static_cast<int8_t>(value));
        else {assert(cursor<bytes.size());value=static_cast<T>(bytes[cursor++]);}
        return *this;
    }
    Bytes & operator&(uint32_t & value)
    {
        if(!saving)value=0;
        for(unsigned shift=0;shift<32;shift+=8)
        {
            int8_t byte=static_cast<int8_t>(value>>shift);*this&byte;
            if(!saving)value|=static_cast<uint32_t>(static_cast<uint8_t>(byte))<<shift;
        }
        return *this;
    }
    template<class T,std::size_t N>Bytes & operator&(std::array<T,N> & values)
    {for(auto & value:values)*this&value;return *this;}
    Bytes & operator&(std::vector<int8_t> & values)
    {
        auto count=static_cast<uint32_t>(values.size());*this&count;
        if(!saving){assert(count<=100);values.resize(count);}
        for(auto & value:values)*this&value;
        return *this;
    }
};
int main()
{
    using V=ESerializationVersion;
    static_assert(static_cast<int>(V::GOONK_WOG_HALF_PRICES)==933);
    static_assert(static_cast<int>(V::GOONK_WOG_EIGHTH_UPGRADES)==934);
    static_assert(static_cast<int>(V::GOONK_WOG_NO_SHOOTING)==935);
    static_assert(static_cast<int>(V::GOONK_WOG_PERPETUAL_DARKNESS)==936);
    static_assert(static_cast<int>(V::GOONK_WOG_LEVEL_ARTIFACTS)==937);
    static_assert(static_cast<int>(V::GOONK_WOG_TOWN_BANNERS)==938);
    static_assert(static_cast<int>(V::GOONK_ERA_TEMPORARY_ARMIES)==939);
    static_assert(static_cast<int>(V::GOONK_WOG_ROGUE_AMBUSH)==940);
    static_assert(static_cast<int>(V::GOONK_ERA_COMMANDER_EXPERIENCE_WORD)==941);
    static_assert(static_cast<int>(V::GOONK_ERA_COMMANDER_CHOICES)==942);
    static_assert(static_cast<int>(V::GOONK_WOG_WAR_MACHINE_SKILLS)==943);
    static_assert(static_cast<int>(V::GOONK_WOG_HENCHMEN_OPTION)==944);
    static_assert(static_cast<int>(V::GOONK_WOG_WAR_MACHINE_UPGRADES)==945);
    static_assert(static_cast<int>(V::GOONK_WOG_ADVENTURE_RULES)==946);
    static_assert(static_cast<int>(V::GOONK_WOG_COMMANDER_SANCTUARY)==947);
    static_assert(static_cast<int>(V::GOONK_WOG_LOAN_BANK)==948);
    static_assert(static_cast<int>(V::GOONK_WOG_CASTLE_UPGRADES)==949);
    static_assert(static_cast<int>(V::GOONK_WOG_FIRST_AID_MAGIC)==950);
    static_assert(static_cast<int>(V::GOONK_WOG_WARFARE)==951);
    static_assert(static_cast<int>(V::GOONK_WOG_WAR_MACHINE_FLEETS)==952);
    static_assert(static_cast<int>(V::GOONK_WOG_COMMANDER_HUTS)==953);
    static_assert(static_cast<int>(V::GOONK_WOG_ENHANCED_COMMANDERS)==954);
    static_assert(static_cast<int>(V::GOONK_WOG_COMMANDER_CLASS_CHOICE)==955);
    static_assert(static_cast<int>(V::GOONK_WOG_COMMANDER_ARTIFACTS)==956);
    static_assert(static_cast<int>(V::GOONK_WOG_ADVENTURE_SERVICES)==957);
    static_assert(static_cast<int>(V::GOONK_WOG_SECONDARY_STATS)==958);
    static_assert(static_cast<int>(V::GOONK_WOG_SECONDARY_EFFECTS)==959);
    static_assert(static_cast<int>(V::GOONK_WOG_MONSTER_WEEKS)==960);
    static_assert(static_cast<int>(V::GOONK_WOG_HERO_SPECIALIZATIONS)==961);
    static_assert(static_cast<int>(V::GOONK_WOG_SPELL_TRAINING)==962);
    static_assert(static_cast<int>(V::GOONK_WOG_MAP_RULE_MODES)==963);
    static_assert(static_cast<int>(V::GOONK_WOG_ERA_SCRIPTS)==964);
    static_assert(V::CURRENT==V::GOONK_WOG_ERA_SCRIPTS);
    // Literal historical wire sizes, independent of the production constants.
    const auto countFor=[](V version){return version>=V::GOONK_WOG_ERA_SCRIPTS?92u:
        version>=V::GOONK_WOG_MAP_RULE_MODES?78u:
        version>=V::GOONK_WOG_SPELL_TRAINING?73u:
        version>=V::GOONK_WOG_HERO_SPECIALIZATIONS?72u:
        version>=V::GOONK_WOG_MONSTER_WEEKS?70u:
        version>=V::GOONK_WOG_SECONDARY_EFFECTS?69u:
        version>=V::GOONK_WOG_SECONDARY_STATS?60u:
        version>=V::GOONK_WOG_ADVENTURE_SERVICES?57u:
        version>=V::GOONK_WOG_COMMANDER_ARTIFACTS?54u:
        version>=V::GOONK_WOG_COMMANDER_CLASS_CHOICE?53u:
        version>=V::GOONK_WOG_ENHANCED_COMMANDERS?52u:
        version>=V::GOONK_WOG_COMMANDER_HUTS?51u:
        version>=V::GOONK_WOG_WAR_MACHINE_FLEETS?50u:
        version>=V::GOONK_WOG_WARFARE?49u:
        version>=V::GOONK_WOG_FIRST_AID_MAGIC?48u:
        version>=V::GOONK_WOG_CASTLE_UPGRADES?47u:
        version>=V::GOONK_WOG_LOAN_BANK?46u:
        version>=V::GOONK_WOG_COMMANDER_SANCTUARY?45u:
        version>=V::GOONK_WOG_ADVENTURE_RULES?44u:
        version>=V::GOONK_WOG_WAR_MACHINE_UPGRADES?37u:
        version>=V::GOONK_WOG_HENCHMEN_OPTION?36u:
        version>=V::GOONK_WOG_WAR_MACHINE_SKILLS?35u:
        version>=V::GOONK_WOG_ROGUE_AMBUSH?32u:
        version>=V::GOONK_WOG_TOWN_BANNERS?31u:
        version>=V::GOONK_WOG_LEVEL_ARTIFACTS?30u:
        version>=V::GOONK_WOG_PERPETUAL_DARKNESS?29u:
        version>=V::GOONK_WOG_NO_SHOOTING?28u:
        version>=V::GOONK_WOG_EIGHTH_UPGRADES?27u:
        version>=V::GOONK_WOG_HALF_PRICES?26u:
        version>=V::GOONK_WOG_DOUBLE_ARTIFACTS?25u:
        version>=V::GOONK_WOG_FORTLESS_TOWNS?24u:
        version>=V::GOONK_MITHRIL_DISPLAY?22u:
        version>=V::GOONK_MITHRIL_RESOURCE_REPLACEMENT?21u:
        version>=V::GOONK_MITHRIL_WEEKLY_SITES?20u:
        version>=V::GOONK_WOG_INVERTED_SPEEDS?19u:
        version>=V::GOONK_WOG_GROUNDED_FLIERS?18u:
        version>=V::GOONK_WOG_EXTRA_DWELLING_CREATURES?17u:
        version>=V::GOONK_WOG_MONTHLY_VISITS?16u:
        version>=V::GOONK_WOG_TOWN_GRAILS?15u:
        version>=V::GOONK_WOG_ARMY_GROWTH?14u:
        version>=V::GOONK_WOG_OPTION_CATALOGUE?13u:
        version>=V::GOONK_WOG_OPTIONS_EXTENDED?7u:6u;};
    for(auto version:{V::GOONK_WOG_OPTIONS,V::GOONK_ERA_GAMEPLAY,V::GOONK_WOG_OPTIONS_EXTENDED,V::GOONK_HENCHMAN_BATTLE_EXPERIENCE,V::GOONK_WOG_OPTION_CATALOGUE,V::GOONK_WOG_ARMY_GROWTH,V::GOONK_WOG_TOWN_GRAILS,V::GOONK_WOG_MONTHLY_VISITS,V::GOONK_ERA3_QUICK_LOCALS,V::GOONK_WOG_EXTRA_DWELLING_CREATURES,V::GOONK_WOG_GROUNDED_FLIERS,V::GOONK_WOG_INVERTED_SPEEDS,V::GOONK_MITHRIL_SOURCE_DWELLINGS,V::GOONK_ERA3_STRING_LOCALS,V::GOONK_ERA3_STRING_RECEIVERS,V::GOONK_ERA3_RANDOM_RANGES,V::GOONK_MITHRIL_WEEKLY_SITES,V::GOONK_MITHRIL_RESOURCE_REPLACEMENT,V::GOONK_MITHRIL_DISPLAY,V::GOONK_ERA_CREATURE_LEVELS,V::GOONK_WOG_FORTLESS_TOWNS,V::GOONK_ERA_TILE_PROPERTIES,V::GOONK_WOG_DOUBLE_ARTIFACTS,V::GOONK_MITHRIL_MINE_TILES,V::GOONK_MITHRIL_SITE_TILES,V::GOONK_ERA_CREATURE_COST_ALIAS,V::GOONK_WOG_HALF_PRICES,V::GOONK_WOG_EIGHTH_UPGRADES,V::GOONK_WOG_NO_SHOOTING,V::GOONK_WOG_PERPETUAL_DARKNESS,V::GOONK_WOG_LEVEL_ARTIFACTS,V::GOONK_WOG_TOWN_BANNERS,V::GOONK_ERA_TEMPORARY_ARMIES,V::GOONK_WOG_ROGUE_AMBUSH,V::GOONK_ERA_COMMANDER_EXPERIENCE_WORD,V::GOONK_ERA_COMMANDER_CHOICES,V::GOONK_WOG_WAR_MACHINE_SKILLS,V::GOONK_WOG_HENCHMEN_OPTION,V::GOONK_WOG_WAR_MACHINE_UPGRADES,V::GOONK_WOG_ADVENTURE_RULES,V::GOONK_WOG_COMMANDER_SANCTUARY,V::GOONK_WOG_LOAN_BANK,V::GOONK_WOG_CASTLE_UPGRADES,V::GOONK_WOG_FIRST_AID_MAGIC,V::GOONK_WOG_WARFARE,V::GOONK_WOG_WAR_MACHINE_FLEETS,V::GOONK_WOG_COMMANDER_HUTS,V::GOONK_WOG_ENHANCED_COMMANDERS,V::GOONK_WOG_COMMANDER_CLASS_CHOICE,V::GOONK_WOG_COMMANDER_ARTIFACTS,V::GOONK_WOG_ADVENTURE_SERVICES,V::GOONK_WOG_SECONDARY_STATS,V::GOONK_WOG_SECONDARY_EFFECTS,V::GOONK_WOG_MONSTER_WEEKS,V::GOONK_WOG_HERO_SPECIALIZATIONS,V::GOONK_WOG_SPELL_TRAINING,V::GOONK_WOG_MAP_RULE_MODES,V::CURRENT})
    {
        ExtraOptionsInfo original;original.cheatsAllowed=false;original.unlimitedReplay=true;
        for(std::size_t i=0;i<original.wogOptions.size();++i)original.wogOptions[i]=static_cast<int8_t>(i%3)-1;
        original.wogOptions[73]=5;
        Bytes writer{true,version,{},0};original.serialize(writer);
        const auto count=countFor(version);const bool catalogue=version>=V::GOONK_WOG_OPTION_CATALOGUE;
        assert(writer.bytes.size()==2+count+(catalogue?4u:0u));writer.bytes.push_back(73);
        Bytes reader{false,version,writer.bytes,0};ExtraOptionsInfo restored;restored.wogOptions.fill(0);restored.serialize(reader);
        assert(!restored.cheatsAllowed&&restored.unlimitedReplay);
        for(std::size_t i=0;i<restored.wogOptions.size();++i)assert(restored.wogOptions[i]==(i<count?original.wogOptions[i]:-1));
        int8_t sentinel=0;reader&sentinel;assert(sentinel==73&&reader.cursor==writer.bytes.size());
    }
    Bytes old{false,V::BONUS_TRIGGER,{1,0,73},0};ExtraOptionsInfo restored;restored.wogOptions.fill(1);restored.serialize(old);
    for(auto choice:restored.wogOptions)assert(choice==-1);
    int8_t sentinel=0;old&sentinel;assert(sentinel==73);
    for(auto version:{V::GOONK_ERA_GAMEPLAY,V::GOONK_WOG_OPTIONS_EXTENDED,V::GOONK_WOG_OPTION_CATALOGUE,V::GOONK_WOG_ARMY_GROWTH,V::GOONK_WOG_TOWN_GRAILS,V::GOONK_WOG_MONTHLY_VISITS,V::GOONK_ERA3_QUICK_LOCALS,V::GOONK_WOG_EXTRA_DWELLING_CREATURES,V::GOONK_WOG_GROUNDED_FLIERS,V::GOONK_WOG_INVERTED_SPEEDS,V::GOONK_MITHRIL_SOURCE_DWELLINGS,V::GOONK_ERA3_STRING_LOCALS,V::GOONK_ERA3_STRING_RECEIVERS,V::GOONK_ERA3_RANDOM_RANGES,V::GOONK_MITHRIL_WEEKLY_SITES,V::GOONK_MITHRIL_RESOURCE_REPLACEMENT,V::GOONK_MITHRIL_DISPLAY,V::GOONK_ERA_CREATURE_LEVELS,V::GOONK_WOG_FORTLESS_TOWNS,V::GOONK_ERA_TILE_PROPERTIES,V::GOONK_WOG_DOUBLE_ARTIFACTS,V::GOONK_MITHRIL_MINE_TILES,V::GOONK_MITHRIL_SITE_TILES,V::GOONK_ERA_CREATURE_COST_ALIAS,V::GOONK_WOG_HALF_PRICES,V::GOONK_WOG_EIGHTH_UPGRADES,V::GOONK_WOG_NO_SHOOTING,V::GOONK_WOG_PERPETUAL_DARKNESS,V::GOONK_WOG_LEVEL_ARTIFACTS,V::GOONK_WOG_TOWN_BANNERS,V::GOONK_ERA_TEMPORARY_ARMIES,V::GOONK_WOG_ROGUE_AMBUSH,V::GOONK_ERA_COMMANDER_EXPERIENCE_WORD,V::GOONK_ERA_COMMANDER_CHOICES,V::GOONK_WOG_WAR_MACHINE_SKILLS,V::GOONK_WOG_HENCHMEN_OPTION,V::GOONK_WOG_WAR_MACHINE_UPGRADES,V::GOONK_WOG_ADVENTURE_RULES,V::GOONK_WOG_COMMANDER_SANCTUARY,V::GOONK_WOG_LOAN_BANK,V::GOONK_WOG_CASTLE_UPGRADES,V::GOONK_WOG_FIRST_AID_MAGIC,V::GOONK_WOG_WARFARE,V::GOONK_WOG_WAR_MACHINE_FLEETS,V::GOONK_WOG_COMMANDER_HUTS,V::GOONK_WOG_ENHANCED_COMMANDERS,V::GOONK_WOG_COMMANDER_CLASS_CHOICE,V::GOONK_WOG_COMMANDER_ARTIFACTS,V::GOONK_WOG_ADVENTURE_SERVICES,V::GOONK_WOG_SECONDARY_STATS,V::GOONK_WOG_SECONDARY_EFFECTS,V::GOONK_WOG_MONSTER_WEEKS,V::GOONK_WOG_HERO_SPECIALIZATIONS,V::GOONK_WOG_SPELL_TRAINING,V::GOONK_WOG_MAP_RULE_MODES,V::CURRENT})
        for(int invalid:{-128,-2,2,6,127})
        {
            const auto count=countFor(version);const auto prefix=version>=V::GOONK_WOG_OPTION_CATALOGUE?4u:0u;
            for(std::size_t i=0;i<count;++i)
            {
                std::vector<int8_t> bytes(2+prefix+count,0);
                if(prefix)bytes[2]=static_cast<int8_t>(count);
                bytes[2+prefix+i]=static_cast<int8_t>(invalid);
                Bytes input{false,version,bytes,0};bool threw=false;
                try{ExtraOptionsInfo value;value.serialize(input);}catch(const std::runtime_error &){threw=true;}
                assert(threw!=(i==73 && invalid==2));
            }
        }
    // A shorter stored catalogue inherits appended choices. An unknown larger
    // catalogue is rejected instead of silently dropping gameplay rules.
    for(unsigned count:{0u,3u,13u,14u,15u,16u,17u,18u,19u,20u,21u,22u,23u,24u,25u,77u,78u,79u,91u,92u,93u})
    {
        std::vector<int8_t> bytes(6+count,0);bytes[2]=static_cast<int8_t>(count);bytes.push_back(73);
        Bytes input{false,V::CURRENT,bytes,0};ExtraOptionsInfo value;bool threw=false;
        try{value.serialize(input);}catch(const std::runtime_error &){threw=true;}
        assert(threw==(count>era_bridge::wogOptionCount));
        if(threw)continue;
        for(std::size_t i=0;i<value.wogOptions.size();++i)assert(value.wogOptions[i]==(i<count?0:-1));
        sentinel=0;input&sentinel;assert(sentinel==73);
    }
    // A new reader must still enforce the capability of an older stream,
    // rather than accepting a future choice merely because its array fits.
    for(auto version:{V::GOONK_WOG_OPTION_CATALOGUE,V::GOONK_WOG_ARMY_GROWTH,V::GOONK_WOG_TOWN_GRAILS,V::GOONK_WOG_MONTHLY_VISITS,V::GOONK_ERA3_QUICK_LOCALS,V::GOONK_WOG_EXTRA_DWELLING_CREATURES,V::GOONK_WOG_GROUNDED_FLIERS,V::GOONK_WOG_INVERTED_SPEEDS,V::GOONK_ERA3_RANDOM_RANGES,V::GOONK_MITHRIL_WEEKLY_SITES,V::GOONK_MITHRIL_RESOURCE_REPLACEMENT,V::GOONK_MITHRIL_DISPLAY,V::GOONK_ERA_CREATURE_LEVELS,V::GOONK_WOG_TOWN_BANNERS,V::GOONK_ERA_TEMPORARY_ARMIES,V::GOONK_WOG_WAR_MACHINE_UPGRADES,V::GOONK_WOG_ADVENTURE_RULES,V::GOONK_WOG_MAP_RULE_MODES})
    {
        const auto count=countFor(version)+1;
        std::vector<int8_t> bytes(6+count,0);bytes[2]=static_cast<int8_t>(count);
        Bytes input{false,version,bytes,0};bool threw=false;
        try{ExtraOptionsInfo value;value.serialize(input);}catch(const std::runtime_error &){threw=true;}
        assert(threw);
    }
}
