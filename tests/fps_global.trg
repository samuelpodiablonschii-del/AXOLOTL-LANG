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

// The at command accepts FPS rates and registers a recurring task.
num at_fps_ticks = 0
at 60fps (
    at_fps_ticks = at_fps_ticks + 1
    if at_fps_ticks >= 3 (
        stop
    )
)
say "TRG_AT_FPS_REGISTERED"
