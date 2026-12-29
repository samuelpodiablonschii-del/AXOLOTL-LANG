// Regression test for typed measurement variables.
unit height = 15vh
unit width = 20vw
unit pixel_size = 24px
unit screen_scale = 10s
unit plain_number = 35
unit copied = height
unit viewport_min = 15vmin
unit viewport_max = 15vmax
unit small_width = 15svw
unit small_height = 15svh
unit large_width = 15lvw
unit large_height = 15lvh
unit dynamic_width = 15dvw
unit dynamic_height = 15dvh
unit inline_viewport = 15vi
unit block_viewport = 15vb
unit small_inline = 15svi
unit small_block = 15svb
unit large_inline = 15lvi
unit large_block = 15lvb
unit dynamic_inline = 15dvi
unit dynamic_block = 15dvb
unit relative_font = 2em
unit root_font = 2rem
unit character_width = 2ch
unit line_height = 2lh
unit container_width = 15cqw
unit container_height = 15cqh
unit physical_inches = 1in
unit physical_points = 12pt
unit default_unit
default unit 8vh
unit default_height
add (manual)
register register_height unit
move register_height 12px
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
if default_height != 8vh (
    passed = false
)
if register_height != 12px (
    passed = false
)

if viewport_min != 15vmin (
    passed = false
)
if viewport_max != 15vmax (
    passed = false
)
if small_width != 15svw (
    passed = false
)
if small_height != 15svh (
    passed = false
)
if large_width != 15lvw (
    passed = false
)
if large_height != 15lvh (
    passed = false
)
if dynamic_width != 15dvw (
    passed = false
)
if dynamic_height != 15dvh (
    passed = false
)
if inline_viewport != 15vi (
    passed = false
)
if block_viewport != 15vb (
    passed = false
)
if small_inline != 15svi (
    passed = false
)
if small_block != 15svb (
    passed = false
)
if large_inline != 15lvi (
    passed = false
)
if large_block != 15lvb (
    passed = false
)
if dynamic_inline != 15dvi (
    passed = false
)
if dynamic_block != 15dvb (
    passed = false
)
if relative_font != 2em (
    passed = false
)
if root_font != 2rem (
    passed = false
)
if character_width != 2ch (
    passed = false
)
if line_height != 2lh (
    passed = false
)
if container_width != 15cqw (
    passed = false
)
if container_height != 15cqh (
    passed = false
)
if physical_inches != 1in (
    passed = false
)
if physical_points != 12pt (
    passed = false
)

if passed = true (
    say "TRG_UNIT_VARIABLES_PASSED"
)
else (
    say "ERROR unit variable values were not preserved"
)
