# Axolotl Syntax Standard v2
Status: canonical design and migration contract
Scope: every Axolotl library, interpreter, VM, compiler, Studio editor, and documentation.

## The rule
Axolotl should be predictable: a learner learns one way to name things, assign values, set properties, call actions, and group statements. Libraries add vocabulary, never a new grammar.

## 1. Canonical spelling
- Keywords, command names, library names, and properties are lowercase.
- Use one canonical spelling for each operation. Deprecated grammar aliases are rejected; there is no silent fallback to another command.
- Multiword properties use the established hyphenated spelling where the runtime supports it; do not invent a second spelling in a new library.
- Names are case-insensitive only where the existing runtime already guarantees that behaviour. Do not silently change identifier semantics as part of a syntax cleanup.

## 2. Values and variables
Canonical declarations:
```axolotl
word playerName = "Sam"
num score = 10
toggle ready = true
```
- `word` is text, `num` is numeric, and `toggle` is boolean.
- Declare values with `word`, `num`, `toggle`, `color`, `list`, or `code`; use an existing name directly when assigning again.
- Assignment always uses `NAME = EXPRESSION`. Do not use `set`, `+=`, `-=`, `*=`, `/=`, `++`, `--`, `increase`, or `decrease` as assignment shortcuts. Write the full expression, for example `score = score + 1`.
- Arithmetic uses `+`, `-`, `*`, and `/`.
- `say` is the only output command. `print` is rejected; `show` is reserved for showing UI elements and is never an output alias. Literal text passed to `say` must be quoted. An unquoted identifier in `say` must resolve to a declared variable; an unknown identifier contributes no output and produces a warning with a line number and a spelling suggestion when available.
- Numeric and boolean literals remain valid unquoted values in `say`.
- Use commas to separate output values with one space: `say "Hello", playerName`. A period inserts a newline. Adjacent values concatenate directly; `/` is division, not a text separator. The `+` operator is arithmetic, not text joining. Unquoted words are never implicit string literals in `say`.

## 3. Commands
Use the same order everywhere: command, target (when needed), then named properties or arguments.
```axolotl
say "Hello", name
say "Score:", score
move player x 10 y 20
color player #FF0000
size player 50
```
- A command that acts on an object names the object immediately after the command.
- Properties are named, not positional, whenever a command has multiple configurable properties.
- Property order is irrelevant: `x 10 y 20` and `y 20 x 10` mean the same thing.
- A property has one meaning across libraries. If two libraries need different concepts, use distinct property names rather than overloading one.
- Do not require redundant punctuation or braces.

## 4. Object creation
Object declarations use the object name first, then a creation expression, then named properties:
```axolotl
art player = create circle x 100 y 100 w 50 h 50 color #FF0000
art ground = create square x 0 y 400 w 800 h 50 color #00FF00
```
UI and art libraries should converge on this object/property model. `struct` is the only declaration keyword for user-defined record types; `record` and `class` are not declaration aliases.

## 5. Blocks and control flow
All multi-statement blocks use parentheses. Braces are not part of canonical Axolotl syntax.
```axolotl
if score > 10 (
    say "Passed"
)
else (
    say "Try again"
)

while score < 100 (
    score = score + 1
)

every 16ms (
    move player x 1
)

at 60fps (
    move player x 1
)
```
- The opening parenthesis may follow the header or appear on the next line, consistently.
- `loop` is not a command; use `while` for condition-controlled repetition.\n- `else if` and `else` attach to the preceding conditional.\n- `at RATEfps ( ... )` schedules a repeating block at a target rate using the same cooperative scheduler as `every`.
- `repeat 3 ( ... )` executes a block a fixed number of times. If the count is a simple numeric variable (for example `repeat x`), that variable is the live counter: its current value is visible inside the block and it is decremented by one after each completed iteration.
- Indentation is for readability; parentheses define the block.
- Conditions use the same comparison and logical operators everywhere: `=`, `==`, `!=`/`≠`, `<`, `<=`, `>`, `>=`, `and`, `or`, `not`.

## 6. Libraries
Imports always use:
```axolotl
add (ui)
add (art)
add (physics)
add (audio)
```
A library may add commands, properties, and values, but must follow sections 1–5. Do not create a second import syntax for a new library.

## 7. Errors and tooling contract
- Parser, interpreter, VM, native compiler, and C runtime must agree on accepted syntax and evaluation.
- Errors identify the source line and column, the unexpected token, and a concise correction where possible.
- Studio autocomplete, syntax highlighting, snippets, and validation use the same canonical vocabulary as the manual. Autocomplete must include command names, subcommands, properties, keywords, and valid values; deprecated aliases must not appear as completions.
- A syntax feature is not complete until it has parser/runtime tests and editor vocabulary coverage.
- Do not silently reinterpret valid existing programs. Compatibility aliases are deprecated only through a documented migration, never removed as part of a consistency-only change.

## 8. Anti-patterns
Do not introduce:
- braces for some blocks and parentheses for others;
- a different property order in each library;
- positional argument puzzles when named properties are clearer;
- multiple spellings for the same new operation;
- library-specific assignment operators;
- hidden indentation rules;
- examples that use syntax the current interpreter cannot run.

## 9. Definition of done for syntax changes
1. The canonical grammar is documented here.
2. This syntax standard is a deliberate breaking cleanup: deprecated aliases are rejected and must be rewritten to the canonical form.
3. Interpreter and VM tests cover the feature.
4. C frontend tests cover it when the C frontend claims support.
5. Desktop and Android Studio autocomplete/highlighting are updated in the same change.
6. `manual.txt`, `code.txt` command reference, examples, desktop autocomplete, and Android autocomplete agree with the implementation.
7. Build and regression results are recorded; unrun tests are never described as passing.
