// Regression coverage for hyphenated object properties and spawned physics bodies.
add (ui)
add (physics)

object ball (
    color #FF5577FF
    shape circle
    x 15
    y 20
    w 10
    h 10
    toughness 2
    durability 35
    fragmentation 8
    fragment-max 30%
    fragment-min 2%
    smoothness 5
    max-sides 6
    min-sides 3
)

spawn object ball 1

physics solid floor 0 92 100 8
physics gravity ball_1 900
physics bounce ball_1 0.82
physics drag ball_1 0.05

squishy ball_1 true
squish ball_1 0.7
squish-speed ball_1 10
squish-bounce ball_1 0.5

physics drag_launch ball_1 1400

say "TRG_OBJECT_PHYSICS_MATERIAL_PASSED"
