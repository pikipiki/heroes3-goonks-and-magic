/*
 * BattleRecording.h, part of VCMI engine
 *
 * License: GNU General Public License v2.0 or later
 */

#pragma once

#include <cstddef>
#include <cstdint>
#include <functional>
#include <optional>
#include <utility>
#include <vector>

namespace hosted_battle
{

using Message = std::vector<std::byte>;
using Messages = std::vector<Message>;

struct Variants
{
	Message current;
	Message settled;
};

class Recording
{
	struct Step
	{
		Variants message;
		std::function<bool()> stillCurrent;
	};

	std::vector<Step> steps;
	std::optional<std::size_t> awaitedTurn;
	bool deploying = false;

public:
	void add(Message message)
	{
		steps.push_back({{{}, std::move(message)}, {}});
	}

	void ask(Variants question, std::function<bool()> unanswered)
	{
		steps.push_back({std::move(question), std::move(unanswered)});
	}

	void begin(Variants start, bool withDeployment)
	{
		deploying = withDeployment;
		steps.push_back({std::move(start), [this]() { return deploying; }});
	}

	void giveTurn(Variants turn)
	{
		const auto position = steps.size();
		awaitedTurn = position;
		steps.push_back({std::move(turn), [this, position]() { return awaitedTurn == position; }});
	}

	void turnTaken()
	{
		awaitedTurn.reset();
	}

	void deploymentEnded()
	{
		deploying = false;
	}

	Messages messages() const
	{
		Messages result;
		for(const auto & step : steps)
		{
			const auto & chosen = step.stillCurrent && step.stillCurrent() ? step.message.current : step.message.settled;
			if(!chosen.empty())
				result.push_back(chosen);
		}
		return result;
	}

	Recording() = default;
	Recording(const Recording &) = delete;
	Recording & operator=(const Recording &) = delete;
};

}
