add (ui)

color r = #FF0000
unit w = 15vh
unit h = 15vh
num x = 35
num y = 45

// Multiline block properties must be parsed as one object declaration.
block shape circle name player
    h h w w x x y y color r
color blue = #0000FF

// CSS viewport, container-fallback, and font-relative units resolve in UI geometry.
block name viewport_probe x 5svw y 5dvh w 20cqw h 12rem color #0000FF
text x 5vi y 8vb size 2rem "Viewport units"

// A following typed declaration must not be consumed as a block property.

// Named object properties update the same live block.
player shape circle
player color r
player angle 15
player scale_x 1.1
player scale_y 1
player visible true

say "TRG_UI_BLOCK_PROPERTIES_PASSED"
