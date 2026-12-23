/*
 * BattleJournal.h, part of VCMI engine
 *
 * License: GNU General Public License v2.0 or later
 */

#pragma once

#include <cstddef>
#include <optional>
#include <sstream>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

namespace hosted_battle
{

struct HeroStep
{
	int seat = 0;
	int hero = 0;
	int x = 0;
	int y = 0;
	int z = 0;
	int transit = 0;
	int battle = 0;

	bool operator==(const HeroStep &) const = default;
};

struct Order
{
	int client = 0;
	std::vector<std::byte> message;

	bool operator==(const Order &) const = default;
};

struct Journal
{
	static constexpr std::string_view prefix = "\nGOONK-BATTLE/1 ";
	static constexpr std::string_view turnPrefix = "\nGOONK-TURN/1 ";
	static constexpr std::size_t largest = 1024 * 1024;

	HeroStep step;
	std::string situation;
	std::vector<Order> orders;

	bool operator==(const Journal &) const = default;

	std::size_t size() const
	{
		std::size_t total = 0;
		for(const auto & order : orders)
			total += order.message.size();
		return total;
	}

	std::string encode() const
	{
		std::ostringstream text;
		text << prefix << step.seat << ' ' << step.hero << ' ' << step.x << ' ' << step.y << ' ' << step.z << ' '
			<< step.transit << ' ' << step.battle << ' ' << situation << ' ' << orders.size();
		for(const auto & order : orders)
			text << ' ' << order.client << ' ' << toHex(order.message);
		return text.str();
	}

	static std::optional<Journal> decode(std::string_view tail)
	{
		const auto turn = tail.rfind(turnPrefix);
		if(turn == std::string_view::npos)
			return std::nullopt;
		const auto start = tail.rfind(prefix, turn);
		if(start == std::string_view::npos)
			return std::nullopt;
		const auto line = tail.substr(start + prefix.size(), turn - start - prefix.size());
		if(line.find('\n') != std::string_view::npos)
			return std::nullopt;
		return read(std::string(line));
	}

private:
	static std::optional<Journal> read(const std::string & line)
	{
		std::istringstream fields(line);
		Journal journal;
		auto & step = journal.step;
		std::size_t count = 0;
		if(!(fields >> step.seat >> step.hero >> step.x >> step.y >> step.z >> step.transit >> step.battle >> journal.situation >> count)
			|| count > largest)
			return std::nullopt;
		for(std::size_t index = 0; index < count; ++index)
		{
			Order order;
			std::string text;
			if(!(fields >> order.client >> text))
				return std::nullopt;
			auto message = fromHex(text);
			if(!message)
				return std::nullopt;
			order.message = std::move(*message);
			journal.orders.push_back(std::move(order));
		}
		std::string rest;
		if(fields >> rest)
			return std::nullopt;
		return journal;
	}

	static std::string toHex(const std::vector<std::byte> & bytes)
	{
		constexpr std::string_view digits = "0123456789abcdef";
		std::string text;
		text.reserve(bytes.size() * 2);
		for(const auto value : bytes)
		{
			text += digits[std::to_integer<std::size_t>(value >> 4)];
			text += digits[std::to_integer<std::size_t>(value & std::byte{15})];
		}
		return text;
	}

	static std::optional<std::vector<std::byte>> fromHex(std::string_view text)
	{
		constexpr std::string_view digits = "0123456789abcdef";
		if(text.empty() || text.size() % 2 != 0)
			return std::nullopt;
		std::vector<std::byte> bytes;
		bytes.reserve(text.size() / 2);
		for(std::size_t index = 0; index < text.size(); index += 2)
		{
			const auto high = digits.find(text[index]);
			const auto low = digits.find(text[index + 1]);
			if(high == std::string_view::npos || low == std::string_view::npos)
				return std::nullopt;
			bytes.push_back(static_cast<std::byte>(high * 16 + low));
		}
		return bytes;
	}
};

}
