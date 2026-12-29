# Phexora brand and Axolotl language identity

This document is the initial source of truth for the ecosystem rebrand.

## Company

- Company name: **Phexora**
- Preferred corporate descriptor: **Phexora Technologies**
- Brand character: abstract, futuristic, premium, versatile across games and general technology.
- Core palette direction: deep purple, violet, lavender, restrained cool highlights.
- Product families may use descriptive suffixes: Phexora Games, Phexora Labs, Phexora Software, Phexora Interactive.

## Programming language

- Public name: **Axolotl**
- Documentation name: **Axolotl programming language**
- Mascot: a distinctive purple axolotl character, not a lettermark.
- Visual identity: recognizable character illustration plus a separate AXOLOTL wordmark.
- Canonical source extension: `.axo` for all new Axolotl-LANG projects.
- Legacy source extension: `.trg` remains readable and runnable for backwards compatibility.
- Existing interpreter/runtime identifiers, C++ symbols, package IDs, build paths and APIs must not be renamed until each dependent tool has a tested migration.
- `.axo` is now introduced as the primary extension with dual-extension file handling, updated editor defaults, Windows/Linux associations, and documentation. Remaining app/platform paths and migration tests must be completed before removing any `.trg` support.

## Migration rules

1. Preserve existing behavior and project history.
2. Keep commits on the existing `main` branches; do not create extra branches or GitHub Actions workflows.
3. Rebrand visible product names, titles, documentation, websites, app labels and artwork before changing internal identifiers.
4. Keep stable Android application IDs and signing/update identity unless a separately tested migration explicitly requires a change.
5. Update links, download URLs, domains, package metadata and deployment settings only after checking their actual dependencies.
6. Retain legacy names in compatibility notes, migration code and historical changelogs where removing them would break users or obscure history.
7. Do not claim a repository, website, app, package or domain has been renamed until the change is verified.

## Rollout order

1. Axolotl language documentation and identity.
2. Main Phexora company website and shared brand assets.
3. Axolotl Studio, Workspace, Learn and Connect.
4. Phexora AI, Browser, OS, AV, tracking and other applications.
5. Game projects and publishing surfaces.
6. Repository names, package metadata, domains and redirects after dependency review.

## Current status

The Axolotl README title and introduction have been updated. This file records the approved naming and compatibility policy; it does not mean the other repositories, deployments, domains or applications have already been rebranded.
