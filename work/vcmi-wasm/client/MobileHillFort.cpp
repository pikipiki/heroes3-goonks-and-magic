#include "StdInc.h"

#ifdef VCMI_EMSCRIPTEN

#include <emscripten/emscripten.h>
#include <emscripten/proxying.h>
#include <emscripten/threading.h>

#include "CPlayerInterface.h"
#include "GameEngine.h"
#include "GameInstance.h"
#include "gui/WindowHandler.h"
#include "widgets/CGarrisonInt.h"
#include "widgets/TextControls.h"
#include "windows/GUIClasses.h"
#include "../lib/CCreatureHandler.h"
#include "../lib/GameLibrary.h"
#include "../lib/callback/CCallback.h"
#include "../lib/entities/ResourceTypeHandler.h"
#include "../lib/gameState/UpgradeInfo.h"
#include "../lib/json/JsonNode.h"
#include "../lib/mapObjects/CGHeroInstance.h"

namespace
{
constexpr int slotCount = 7;

enum class Action { Snapshot, Confirm, Close };

struct Upgrade
{
 SlotID slot;
 CreatureID source;
 CreatureID target;
 int count;
 ResourceSet cost;
};

struct Quote
{
 JsonNode view;
 std::vector<Upgrade> upgrades;
 int hash = 0;
};

struct Session
{
 std::weak_ptr<CHillFortWindow> window;
 std::vector<Upgrade> upgrades;
 size_t completed = 0;
 std::optional<std::chrono::steady_clock::time_point> sent;
 int hash = 0;
 std::string status;

 bool running() const { return status == "running"; }
};

Session session;

JsonNode stackRect(const CGarrisonInt & garrison, SlotID slot)
{
 JsonNode result;
 for(const auto child : garrison.children)
 {
  const auto stack = dynamic_cast<const CGarrisonSlot *>(child);
  if(!stack || stack->getSlot() != slot || stack->getGarrison() != EGarrisonType::UPPER)
   continue;
  const auto & rect = stack->getPosition();
  result["x"].Integer() = rect.x;
  result["y"].Integer() = rect.y;
  result["w"].Integer() = rect.w;
  result["h"].Integer() = rect.h;
  break;
 }
 return result;
}

template<class Widget>
Widget * childOf(const CHillFortWindow & window)
{
 for(const auto child : window.children)
  if(const auto match = dynamic_cast<Widget *>(child))
   return match;
 return nullptr;
}

Quote quoteFor(CPlayerInterface & player, const CGHeroInstance & hero, const CGarrisonInt & garrison, const std::string & title)
{
 Quote quote;
 quote.view["armyId"].Integer() = hero.id.getNum();
 quote.view["title"].String() = title;
 auto & rows = quote.view["units"].Vector();
 for(int index = 0; index < slotCount; ++index)
 {
  const SlotID slot(index);
  const auto stack = hero.getStackPtr(slot);
  if(!stack)
   continue;
  const auto source = stack->getCreatureID();
  const auto count = stack->getCount();
  UpgradeInfo info(source);
  player.cb->fillUpgradeInfo(&hero, slot, info);
  JsonNode unit;
  unit["id"].Integer() = source.getNum();
  unit["name"].String() = stack->getCreature()->getNameSingularTranslated();
  unit["count"].Integer() = count;
  unit["slot"].Integer() = index;
  unit["rect"] = stackRect(garrison, slot);
  unit["available"].Bool() = info.canUpgrade();
  unit["limited"].Bool() = info.hasUpgrades() && !info.canUpgrade();
  if(info.canUpgrade())
  {
   const auto target = info.getUpgrade();
   const auto cost = info.getUpgradeTotalCostsFor(target, count);
   unit["targetId"].Integer() = target.getNum();
   unit["targetName"].String() = target.toCreature()->getNameSingularTranslated();
   for(const auto resource : LIBRARY->resourceTypeHandler->getAllObjects())
    unit["cost"].Vector().push_back(JsonNode(int64_t(cost[resource])));
   quote.upgrades.push_back({slot, source, target, count, cost});
  }
  rows.push_back(std::move(unit));
 }
 uint32_t hash = 2166136261u;
 for(const unsigned char value : quote.view.toCompactString())
  hash = (hash ^ value) * 16777619u;
 quote.hash = int(hash & 0x7fffffffu);
 quote.view["hash"].Integer() = quote.hash;
 return quote;
}

bool payable(const CCallback & callback, const std::vector<Upgrade> & upgrades, size_t first)
{
 ResourceSet total;
 for(size_t index = first; index < upgrades.size(); ++index)
 {
  for(const auto resource : LIBRARY->resourceTypeHandler->getAllObjects())
  {
   const auto value = upgrades[index].cost[resource];
   if(value < 0 || int64_t(value) + total[resource] > std::numeric_limits<TResource>::max())
    return false;
   total[resource] += value;
  }
 }
 return !upgrades.empty() && callback.getResourceAmount().canAfford(total);
}

void confirm(const CCallback & callback, Quote & quote, int mask, int hash)
{
 session.hash = hash;
 session.status = "changed";
 session.completed = 0;
 session.sent.reset();
 if(quote.hash != hash || mask <= 0 || mask >= (1 << slotCount))
  return;
 std::erase_if(quote.upgrades, [mask](const Upgrade & upgrade){ return !(mask & (1 << upgrade.slot.getNum())); });
 int validMask = 0;
 for(const auto & upgrade : quote.upgrades)
  validMask |= 1 << upgrade.slot.getNum();
 if(validMask != mask || !payable(callback, quote.upgrades, 0))
  return;
 session.upgrades = std::move(quote.upgrades);
 session.status = "running";
}

bool advance(CPlayerInterface & player, const CGHeroInstance & hero)
{
 const auto & upgrade = session.upgrades[session.completed];
 const auto stack = hero.getStackPtr(upgrade.slot);
 if(!player.makingTurn || hero.getOwner() != player.playerID || !stack || stack->getCount() != upgrade.count)
  return false;
 const auto current = stack->getCreatureID();
 const auto now = std::chrono::steady_clock::now();
 if(session.sent)
 {
  if(current == upgrade.target)
  {
   session.sent.reset();
   if(++session.completed == session.upgrades.size())
    session.status = "done";
   return true;
  }
  return current == upgrade.source && now - *session.sent < std::chrono::seconds(10);
 }
 if(current != upgrade.source || !payable(*player.cb, session.upgrades, session.completed))
  return false;
 UpgradeInfo info(current);
 player.cb->fillUpgradeInfo(&hero, upgrade.slot, info);
 if(!info.canUpgrade() || info.getUpgrade() != upgrade.target || info.getUpgradeTotalCostsFor(upgrade.target, upgrade.count) != upgrade.cost)
  return false;
 player.cb->upgradeCreature(&hero, upgrade.slot, upgrade.target);
 session.sent = now;
 return true;
}

void publish(JsonNode data)
{
 static emscripten::ProxyingQueue queue;
 queue.proxyAsync(emscripten_main_runtime_thread_id(), [text = data.toCompactString()] {
  EM_ASM({
   window.dispatchEvent(new CustomEvent('goonk-hill-fort', {detail: JSON.parse(UTF8ToString($0))}));
  }, text.c_str());
 });
}

void handle(Action action, int mask, int hash, uintptr_t token)
{
 JsonNode data;
 data["windowToken"].Integer() = token;
 data["action"].Integer() = static_cast<int>(action);
 const auto window = ENGINE->windows().topWindow<CHillFortWindow>();
 if(session.window.lock() != window)
 {
  session = {};
  session.window = window;
 }
 auto player = GAME ? GAME->interface() : nullptr;
 if(!window || token != reinterpret_cast<uintptr_t>(static_cast<const CIntObject *>(window.get())) || !player || !player->cb)
 {
  publish(std::move(data));
  return;
 }
 const auto garrison = childOf<CGarrisonInt>(*window);
 const auto hero = garrison ? dynamic_cast<const CGHeroInstance *>(garrison->upperArmy()) : nullptr;
 if(!hero)
 {
  publish(std::move(data));
  return;
 }
 if(action == Action::Close && !session.running())
 {
  window->close();
  publish(std::move(data));
  return;
 }
 if(session.running() && !advance(*player, *hero))
  session.status = "failed";
 const auto title = childOf<CLabel>(*window);
 auto quote = quoteFor(*player, *hero, *garrison, title ? title->getText() : "");
 if(action == Action::Confirm && !session.running() && player->makingTurn && hero->getOwner() == player->playerID)
  confirm(*player->cb, quote, mask, hash);
 data["quote"] = std::move(quote.view);
 data["operation"]["armyId"].Integer() = hero->id.getNum();
 data["operation"]["hash"].Integer() = session.hash;
 data["operation"]["status"].String() = session.status;
 data["operation"]["completedSteps"].Integer() = session.completed;
 publish(std::move(data));
}
}

extern "C" void EMSCRIPTEN_KEEPALIVE vcmiMobileHillFort(int action, int mask, int hash, int token)
{
 if(!ENGINE || action < 0 || action > 2)
  return;
 ENGINE->dispatchMainThread([=] { handle(static_cast<Action>(action), mask, hash, static_cast<uintptr_t>(token)); });
}
#endif
