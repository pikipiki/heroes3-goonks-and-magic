#pragma once

template<typename Value>
Value runtimeInput(Value value)
{
	volatile Value input = value;
	return input;
}
