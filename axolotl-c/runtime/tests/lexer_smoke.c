#include "axolotl_frontend.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    const char source[] =
        "var score = 12.5e+2 // comment\n"
        "word name = \"Ada > Grace\"\n"
        "if score >= 10 && !false (\n"
        "  say name / score\n"
        ")\n";
    axolotl_token tokens[128];
    size_t count = 0;
    axolotl_diagnostic diagnostic;
    assert(axolotl_lex(source, strlen(source), tokens, 128, &count,
                   "lexer-smoke.trg", &diagnostic));
    assert(count > 20);
    assert(tokens[count - 1].kind == AXOLOTL_TOKEN_EOF);
    assert(tokens[0].kind == AXOLOTL_TOKEN_IDENTIFIER);
    assert(axolotl_token_text_equals(source, &tokens[0], "var"));

    {
        const char bad[] = "say \"unfinished";
        assert(!axolotl_lex(bad, strlen(bad), tokens, 128, &count,
                        "bad.trg", &diagnostic));
        assert(diagnostic.code == AXOLOTL_ERROR_SYNTAX);
        assert(diagnostic.line == 1);
    }
    {
        const char small[] = "a b c";
        assert(!axolotl_lex(small, strlen(small), tokens, 2, &count,
                        "capacity.trg", &diagnostic));
        assert(diagnostic.code == AXOLOTL_ERROR_OVERFLOW);
    }
    puts("Axolotl C lexer tests passed.");
    return 0;
}
