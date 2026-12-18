/* Source77 rule113 price-table transitions; GPL-2.0-or-later. */
#pragma once
#include "../CGameHandler.h"
#include "../../lib/era/EraCreaturePrices.h"
#include "../../lib/era/EraCreaturePriceRules.h"
#include "../../lib/era/EraSourceCreatureLevels.h"
#include "../../lib/era/EraMapRulesModel.h"
#include "../../lib/CPlayerState.h"
#include "../../lib/networkPacks/EraGameplayPacks.h"

namespace era_compat::creature_prices
{
inline void longerBattleCreatureCosts(CGameHandler & handler)
{
    struct Price { const char * creature; GameResID::Type resource; int amount; };
    constexpr std::array prices{
        Price{"core:champion", GameResID::ORE, 2},
        Price{"core:warUnicorn", GameResID::GEMS, 1},
        Price{"core:nagaQueen", GameResID::MERCURY, 1},
        Price{"core:efreetSultan", GameResID::SULFUR, 1},
        Price{"core:dreadKnight", GameResID::CRYSTAL, 1},
        Price{"core:scorpicore", GameResID::MERCURY, 1},
        Price{"core:cyclopKing", GameResID::GEMS, 1},
        Price{"core:wyvernMonarch", GameResID::CRYSTAL, 1},
        Price{"core:magicElemental", GameResID::SULFUR, 1},
    };
    auto next = state(handler.gameInfo());
    if (next.isNull())
    {
        next["version"].Integer() = 1;
        next["halfApplied"].Bool() = false;
        next["values"].Struct();
    }
    for (const auto & price : prices)
    {
        const CreatureID id(CreatureID::decode(price.creature));
        if (id.hasValue())
            next["values"][std::to_string(id.getNum())][std::to_string(price.resource)].Integer() = price.amount;
    }
    EraGameplayChange packet;
    packet.system = "creaturePrices";
    packet.state = std::move(next);
    handler.sendAndApply(packet);
}

inline void longerBattles(CGameHandler & handler)
{
    auto saved = map_rules::state(handler.gameInfo());
    if (!saved["rules"]["41"].Bool() || saved["battleExtenderApplied"].Bool())
        return;

    longerBattleCreatureCosts(handler);
    saved["battleExtenderApplied"].Bool() = true;
    EraGameplayChange packet;
    packet.system = "mapRules";
    packet.state = std::move(saved);
    handler.sendAndApply(packet);
}

inline void playerTurn(CGameHandler & gh,PlayerColor player)
{
    if(!map_rules::state(gh.gameInfo())["rules"]["113"].Bool())return;
    const int day=gh.gameInfo().getDate(Date::DAY);
    if(day<=1)return;
    const bool desired=::era_bridge::creature_prices::wantsHalf(day,
        gh.gameInfo().getPlayerState(player)->isHuman(),gh.gameInfo().getDate(Date::DAY_OF_WEEK));
    auto next=state(gh.gameInfo());
    if(next.isNull())
    {
        next["version"].Integer()=1;next["halfApplied"].Bool()=false;next["values"].Struct();
    }
    if(next["halfApplied"].Bool()==desired)return;
    LIBRARY->creatures()->forEach([&](const Creature * entry,bool &)
    {
        const auto id=entry->getId();
        const auto * creature=id.toCreature();
        const auto source=::era_bridge::sourceCreatureIdForLevel(creature->getJsonKey());
        // Source145..149 are excluded. Native-only creatures participate in
        // the expanded native roster; native-only machines retain their price.
        if(source?!::era_bridge::creature_prices::affectedSourceCreature(*source)
            :creature->warMachine!=ArtifactID::NONE)return;
        const int32_t previous=gold(&gh.gameInfo(),*creature);
        next["values"][std::to_string(id.getNum())]["6"].Integer()=desired
            ?::era_bridge::creature_prices::half(previous)
            : ::era_bridge::creature_prices::restore(previous);
    });
    next["halfApplied"].Bool()=desired;
    next["revision"].Integer()=static_cast<uint32_t>(next["revision"].Integer()+1);
    EraGameplayChange packet;packet.system="creaturePrices";packet.state=std::move(next);gh.sendAndApply(packet);
}
}
