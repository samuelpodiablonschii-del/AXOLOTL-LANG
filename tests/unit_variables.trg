// Regression test for typed measurement variables.
unit height = 15vh
unit width = 20vw
unit pixel_size = 24px
unit screen_scale = 10s
unit plain_number = 35
unit copied = height
unit default_unit
copied = 22px

toggle passed = true
if height != 15vh (
    passed = false
)
if width != 20vw (
    passed = false
)
if pixel_size != 24px (
    passed = false
)
if screen_scale != 10s (
    passed = false
)
if plain_number != 35 (
    passed = false
)
if copied != 22px (
    passed = false
)
if default_unit != 0 (
    passed = false
)

if passed = true (
    say "TRG_UNIT_VARIABLES_PASSED"
)
else (
    say "ERROR unit variable values were not preserved"
)
