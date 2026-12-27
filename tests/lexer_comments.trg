// Lexer regression: comments are removed outside quotes only.
word url = "https://example.com/a//b" // trailing comment with fake (
word single_path = 'folder//item' // single-quoted literal also keeps //
toggle passed = true // trailing comment

if passed = true ( // block header comment with fake )
    // fake closing ) and opening ( must not affect block matching
    if url != "https://example.com/a//b" (
        passed = false
    )
    if single_path != 'folder//item' (
        passed = false
    )
    // another comment with } ) (
)

if passed = true (
    say "TRG_LEXER_COMMENTS_PASSED" // trailing output comment
)
else (
    say "ERROR lexer changed text inside a quoted literal"
)
