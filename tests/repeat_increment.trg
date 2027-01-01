// Regression coverage for fixed-count repeat and numeric shorthand.
num score = 0
score += 2
score++

num repetitions = 0
repeat 10
(
    repetitions++
)

num fixed_three = 0
repeat 3 (
    fixed_three += 1
)

num nested = 0
repeat 2
(
    repeat 3
    (
        nested += 1
    )
)

test begin "repeat and increment"
test equal score 3
num arithmetic = 12
arithmetic -= 2
arithmetic *= 3
arithmetic /= 2
test equal arithmetic 15
num squared = 7
num square_result = squared**
test equal square_result 49
test equal repetitions 10
test equal fixed_three 3
test equal nested 6
num remaining = 5
num variable_runs = 0
repeat remaining (
    say "REMAINING=" remaining
    variable_runs += 1
)

test equal remaining 0
test equal variable_runs 5
num fast_count
repeat 1000000
(
    fast_count += 1
)

test equal fast_count 1000000

// Regression: the exact self-decrementing loop is folded to one safe calculation.
num x
repeat 100000000
(
    x = x -1
)
test equal x -100000000

num y
repeat 100000000
(
    y = y + 1
)
test equal y 100000000


// A repeated self-multiplication is reduced to x * factor^count when exact.
num geometric = 2
repeat 10
(
    geometric = geometric * 2
)
test equal geometric 2048

say "TRG_REPEAT_INCREMENT_PASSED"
test summary

