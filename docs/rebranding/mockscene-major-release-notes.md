# Mockscene v1.0.0 — Breaking-Major Release Notes

This release is a full rebrand from Ink to Mockscene with no legacy runtime aliases.

## Breaking Changes

- Product branding: `Ink` -> `Mockscene`
- Domain terms: `board` -> `storyboard`, `artboard` -> `scene`
- MCP tool prefix: `ink_*` -> `mockscene_*`
- Persistence API: `/api/ink-*` -> `/api/mockscene-*`
- Local workspace data: `.ink/` -> `.mockscene/`
- Environment variables: `INK_*` -> `MOCKSCENE_*`
- CLI binary: `ink` -> `mockscene`

## Migration Guide

1. Update MCP tool calls to `mockscene_*` names.
2. Update bridge method names to storyboard/scene variants.
3. Replace API integrations with:
   - `/api/mockscene-storyboards`
   - `/api/mockscene-active`
4. Update environment variable names:
   - `MOCKSCENE_WS_URL`
   - `MOCKSCENE_AUTO_LAUNCH`
   - `MOCKSCENE_WEB_PORT`
   - `MOCKSCENE_RELAY_PORT`
   - `MOCKSCENE_NO_OPEN`
   - `MOCKSCENE_PORT`
5. Use the `mockscene` CLI binary and package.

## Automatic Local Data Migration

At startup, Mockscene migrates legacy local data to `.mockscene/` when needed:

- Copies `.ink/*.json` into `.mockscene/` on first run (if `.mockscene/` is empty)
- Copies legacy `.ink/.active` to `.mockscene/.active`
- Migrates `design.ink` to `.mockscene/<slug>.json` when applicable
- Normalizes legacy node payloads:
  - `type: \"artboard\"` -> `type: \"scene\"`
  - IDs prefixed with `artboard-` -> `scene-`
  - Node references (`parentId`, `childrenIds`, `rootIds`, arrows) are remapped

Theme and annotation localStorage keys are also migrated:

- `ink-theme` -> `mockscene-theme`
- `ink-annotations-*` -> `mockscene-annotations-*`

## Full Mapping

For the exhaustive rename matrix, see:

- `docs/rebranding/mockscene-breaking-major.md`
