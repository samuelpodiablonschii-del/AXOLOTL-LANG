add (ui)
add (style)

color green = #00FF00

style playButton (
    y = 5
    x = 10
    w = 80
    h = 20
    color green
)

repeat 2 (
    block style playButton
)

say "TRG_BLOCK_STYLE_PASSED"
