// Regression test: live global FPS value and FPS measurement literals.
code optimize = (
    say "FPS_OPTIMIZE_CALLBACK"
)
if 30fps > 20fps (
    optimize
)
if fps >= 0fps (
    say "FPS_GLOBAL_AVAILABLE"
)
say "TRG_FPS_GLOBAL_PASSED"
