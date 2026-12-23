#include "../../serverapp/BattleRecording.h"

#undef NDEBUG
#include <cassert>
#include <string_view>

using namespace hosted_battle;

static Message message(std::string_view text)
{
	Message bytes;
	for(const char symbol : text)
		bytes.push_back(static_cast<std::byte>(symbol));
	return bytes;
}

static Variants variants(std::string_view current, std::string_view settled)
{
	return {message(current), message(settled)};
}

static void keepsTheOrderOfEvents()
{
	Recording recording;
	recording.add(message("state"));
	recording.begin(variants("deploy", "fight"), false);
	recording.add(message("round"));
	assert((recording.messages() == Messages{message("state"), message("fight"), message("round")}));
}

static void onlyAsksForTheTurnStillAwaited()
{
	Recording recording;
	recording.giveTurn(variants("ask one", "show one"));
	assert(recording.messages().back() == message("ask one"));
	recording.turnTaken();
	recording.add(message("strike"));
	recording.giveTurn(variants("ask two", "show two"));
	assert((recording.messages() == Messages{message("show one"), message("strike"), message("ask two")}));
	recording.turnTaken();
	assert(recording.messages().back() == message("show two"));
}

static void reopensTheDeploymentWhileItLasts()
{
	Recording recording;
	recording.begin(variants("deploy", "fight"), true);
	assert(recording.messages().front() == message("deploy"));
	recording.deploymentEnded();
	assert(recording.messages().front() == message("fight"));
}

static void asksAnUnansweredQuestionAgain()
{
	Recording recording;
	bool unanswered = true;
	recording.ask(variants("choose", ""), [&]() { return unanswered; });
	assert((recording.messages() == Messages{message("choose")}));
	unanswered = false;
	assert(recording.messages().empty());
}

int main()
{
	keepsTheOrderOfEvents();
	onlyAsksForTheTurnStillAwaited();
	reopensTheDeploymentWhileItLasts();
	asksAnUnansweredQuestionAgain();
}
