#pragma once
#include "NetPacksBase.h"
#include "../json/JsonNode.h"
#include "../mapObjects/army/CArmedInstance.h"
VCMI_LIB_NAMESPACE_BEGIN
struct DLL_LINKAGE EraGameplayChange : public CPackForClient
{
    std::string system;
    JsonNode state;
    void visitTyped(ICPackVisitor & visitor) override;
    template<class Handler> void serialize(Handler & h){h & system;h & state;}
};
/// Exactly one of army (create) or removedArmy (release) is supplied. An army
/// reserves an ID but never enters tiles, map object scans or visit dispatch.
struct DLL_LINKAGE TemporaryBattleArmyChange : public CPackForClient
{
    std::shared_ptr<CArmedInstance> army;
    ObjectInstanceID removedArmy = ObjectInstanceID::NONE;
    void visitTyped(ICPackVisitor & visitor) override;
    template<class Handler> void serialize(Handler & h){h & army;h & removedArmy;}
};
// Original resource writes preserve their signed32 word. Native SetResources
// applies a cap and positivity pass to the entire resource set instead.
struct DLL_LINKAGE EraResourceWordChange : public CPackForClient
{
    PlayerColor player = PlayerColor::NEUTRAL;
    GameResID resource = GameResID::GOLD;
    int32_t amount = 0;
    void visitTyped(ICPackVisitor & visitor) override;
    template<class Handler> void serialize(Handler & h){h & player;h & resource;h & amount;}
};
// Exact original commander XP record and its independent hero-XP baseline.
struct DLL_LINKAGE EraCommanderWordChange : public CPackForClient
{
    ObjectInstanceID hero;
    int32_t experience = 0;
    int32_t reference = 0;
    int8_t commanderType = -1;
    void visitTyped(ICPackVisitor & visitor) override;
    template<class Handler> void serialize(Handler & h){h & hero;h & experience;h & reference;h & commanderType;}
};
struct DLL_LINKAGE MithrilAction : public CPackForServer
{
    ObjectInstanceID object;
    int32_t choice=0;
    uint32_t revision=0;
    void visitTyped(ICPackVisitor & visitor) override;
    template<class Handler> void serialize(Handler & h)
    {h & static_cast<CPackForServer &>(*this);h & object;h & choice;h & revision;}
};
struct DLL_LINKAGE WarMachineParticipation : public CPackForServer
{
    ObjectInstanceID hero;
    ArtifactID artifact;
    bool active = true;
    void visitTyped(ICPackVisitor & visitor) override;
    template<class Handler> void serialize(Handler & handler)
    {handler & static_cast<CPackForServer &>(*this);handler & hero;handler & artifact;handler & active;}
};
struct DLL_LINKAGE RecruitCommander : public CPackForServer
{
	ObjectInstanceID hero;
	void visitTyped(ICPackVisitor & visitor) override;
	template<class Handler> void serialize(Handler & handler)
	{
		handler & static_cast<CPackForServer &>(*this);
		handler & hero;
	}
};
struct DLL_LINKAGE SorceryRemoteVisit : public CPackForServer
{
	ObjectInstanceID hero;
	ObjectInstanceID object;
	void visitTyped(ICPackVisitor & visitor) override;
	template<class Handler> void serialize(Handler & handler)
	{
		handler & static_cast<CPackForServer &>(*this);
		handler & hero;
		handler & object;
	}
};
struct DLL_LINKAGE EspionageOrders : public CPackForServer
{
	ObjectInstanceID hero;
	void visitTyped(ICPackVisitor & visitor) override;
	template<class Handler> void serialize(Handler & handler)
	{
		handler & static_cast<CPackForServer &>(*this);
		handler & hero;
	}
};
struct DLL_LINKAGE ResetNeutralLootPrompts : public CPackForServer
{
	void visitTyped(ICPackVisitor & visitor) override;
	template<class Handler> void serialize(Handler & handler)
	{
		handler & static_cast<CPackForServer &>(*this);
	}
};
VCMI_LIB_NAMESPACE_END
