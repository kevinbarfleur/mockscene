# Mockscene Breaking-Major Migration Matrix

This document is the authoritative old -> new rename contract for the total rebrand.

## Product And Domain Terms

| Legacy | New |
| --- | --- |
| Ink | Mockscene |
| board | storyboard |
| boards | storyboards |
| artboard | scene |
| artboards | scenes |

## MCP Tool Prefix And Names

All `ink_*` MCP tools move to `mockscene_*`.

Key domain tools:

| Legacy | New |
| --- | --- |
| `ink_create_artboard` | `mockscene_create_scene` |
| `ink_list_boards` | `mockscene_list_storyboards` |
| `ink_switch_board` | `mockscene_switch_storyboard` |
| `ink_create_board` | `mockscene_create_storyboard` |
| `ink_delete_board` | `mockscene_delete_storyboard` |
| `ink_rename_board` | `mockscene_rename_storyboard` |

Non-domain tools:

- `ink_ping` -> `mockscene_ping`
- `ink_connection_status` -> `mockscene_connection_status`
- `ink_get_basic_info` -> `mockscene_get_basic_info`
- `ink_get_selection` -> `mockscene_get_selection`
- `ink_get_tree_summary` -> `mockscene_get_tree_summary`
- `ink_get_children` -> `mockscene_get_children`
- `ink_get_node_info` -> `mockscene_get_node_info`
- `ink_get_computed_styles` -> `mockscene_get_computed_styles`
- `ink_get_screenshot` -> `mockscene_get_screenshot`
- `ink_get_jsx` -> `mockscene_get_jsx`
- `ink_write_html` -> `mockscene_write_html`
- `ink_update_styles` -> `mockscene_update_styles`
- `ink_set_text_content` -> `mockscene_set_text_content`
- `ink_delete_nodes` -> `mockscene_delete_nodes`
- `ink_duplicate_nodes` -> `mockscene_duplicate_nodes`
- `ink_rename_nodes` -> `mockscene_rename_nodes`
- `ink_finish_working` -> `mockscene_finish_working`
- `ink_get_annotations` -> `mockscene_get_annotations`
- `ink_reply_annotation` -> `mockscene_reply_annotation`
- `ink_resolve_annotation` -> `mockscene_resolve_annotation`
- `ink_create_arrow` -> `mockscene_create_arrow`
- `ink_update_arrow` -> `mockscene_update_arrow`
- `ink_delete_arrow` -> `mockscene_delete_arrow`
- `ink_get_arrows` -> `mockscene_get_arrows`

## Bridge Method Names

| Legacy | New |
| --- | --- |
| `createArtboard` | `createScene` |
| `listBoards` | `listStoryboards` |
| `switchBoard` | `switchStoryboard` |
| `createBoard` | `createStoryboard` |
| `deleteBoard` | `deleteStoryboard` |
| `renameBoard` | `renameStoryboard` |

## Response Payload Keys

| Legacy | New |
| --- | --- |
| `activeBoard` | `activeStoryboard` |
| `boardCount` | `storyboardCount` |
| `artboardCount` | `sceneCount` |
| `artboards` | `scenes` |

## Persistence And Runtime API

| Legacy | New |
| --- | --- |
| `.ink/` | `.mockscene/` |
| `/api/ink-boards` | `/api/mockscene-storyboards` |
| `/api/ink-active` | `/api/mockscene-active` |
| localStorage `ink-theme` | localStorage `mockscene-theme` |
| localStorage `ink-annotations-*` | localStorage `mockscene-annotations-*` |

## Environment And Build Constants

| Legacy | New |
| --- | --- |
| `INK_WEB_PORT` | `MOCKSCENE_WEB_PORT` |
| `INK_RELAY_PORT` | `MOCKSCENE_RELAY_PORT` |
| `INK_WS_URL` | `MOCKSCENE_WS_URL` |
| `INK_AUTO_LAUNCH` | `MOCKSCENE_AUTO_LAUNCH` |
| `INK_NO_OPEN` | `MOCKSCENE_NO_OPEN` |
| `INK_PORT` | `MOCKSCENE_PORT` |
| `__INK_RELAY_PORT__` | `__MOCKSCENE_RELAY_PORT__` |

## Workspace And Package Identity

| Legacy | New |
| --- | --- |
| root package `ink` | root package `mockscene-workspace` |
| `@ink/app` | `@mockscene/app` |
| `@ink/mcp-server` | `@mockscene/mcp-server` |
| CLI package `ink-design` | CLI package `mockscene` |
| CLI bin `ink` | CLI bin `mockscene` |
| MCP server alias key `ink` | MCP server alias key `mockscene` |

## Data Migration Policy

- Existing `.ink/*.json` documents remain loadable and are migrated to `.mockscene/`.
- Legacy node type `"artboard"` is normalized to `"scene"` at load/save boundaries.
- Existing `.ink/.active` is migrated to `.mockscene/.active`.
- Legacy API paths and keys are not retained as public aliases after the major cut.
