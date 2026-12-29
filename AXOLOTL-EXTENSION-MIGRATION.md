# Axolotl-LANG source files

## Canonical extension

Use `.axo` for every new Axolotl-LANG source file.

Examples:

- `main.axo`
- `game.axo`
- `Start-Here.axo`

## Backwards compatibility

The runtime and editor continue to accept existing `.trg` files. This is intentional: changing the extension must not make existing projects, shared files, tests, or older installations unusable.

- New files and Save As defaults should use `.axo`.
- Open dialogs should show both `.axo` and `.trg`.
- File associations should register `.axo` as the primary type and retain `.trg` as a legacy alias.
- Source-module loaders should accept both extensions.
- Compiled bytecode extensions such as `.trgb` and `.trgc` are separate formats and are not source-file extensions.

## Migration

To migrate an existing project, rename its source files from `.trg` to `.axo`, then update any references to those filenames in project manifests, scripts, imports, and build commands. Do not rename binary assets, generated bundles, or compiled bytecode files.

Keep legacy `.trg` test fixtures where they specifically verify compatibility. Do not remove legacy support until a future release has a tested project migration tool and a deliberate compatibility policy.
