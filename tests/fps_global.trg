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
\n// The at command accepts FPS rates and registers a recurring task.\nnum at_fps_ticks = 0\nat 60fps (\n    at_fps_ticks = at_fps_ticks + 1\n    if at_fps_ticks >= 3 (\n        stop\n    )\n)\nsay "TRG_AT_FPS_REGISTERED"\n