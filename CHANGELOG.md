# Changelog

## [In Development] - Unreleased

<!--
> [!NOTE]
>

> [!TIP]
>

> [!IMPORTANT]
>

> [!WARNING]
>

> [!CAUTION]
>

Section Order:

### Added
### Fixed
### Changed
### Removed
-->

<!-- Your changes go here -->

### Fixed

- Development dependencies: `minimatch` 11.0.10 → 11.0.31 in both lockfiles (Dependabot alert GHSA-p9q2-3w37-w9wr, CPU DoS); the app itself is not affected
- Development dependencies: `js-yaml` 4.3.2 → 4.3.3 in the frontend lockfile (Dependabot alert GHSA-2xrw-5p2q-h55j, resource consumption); the app itself is not affected

## [5.2.2] - 2026-12-27

### Changed

- ESI compatibility date raised to `2026-11-19`
- The translation scanner strips TypeScript with Vite; the unmaintained `i18next-scanner-typescript` is removed
- CI: pull requests test the required combinations and Python 3.14 (6 jobs instead of 17); all combinations, Alliance Auth 6 and the migration check run weekly, by hand and in release pull requests
- Ruff replaces flake8, isort, black, pyupgrade, yesqa, black-disable-checker, pygrep-hooks and the pre-commit hooks `check-ast`, `debug-statements` and `check-builtin-literals`; `.flake8` and `.isort.cfg` move to `.ruff.toml`; pylint runs on all CPU cores (`--jobs=0`)

## [5.2.1] - 2026-12-20

### Fixed

- Dark blue buttons have readable text in the light theme

### Changed

- Frontend: aa-geuthur-react 2.1.0, more contrast for small texts, tables can be sorted with the keyboard, button styles come from the package

## [5.2.0] - 2026-12-20

### Fixed

- Weblate project slug in `.make/config.ini` is `allianceauth` (was `alliance-auth`), so `Report-Msgid-Bugs-To` in the translation files points to the right Weblate page

### Changed

- Frontend: aa-geuthur-react 2.0.1, the language files are revalidated on every page load, so new translations show up without a hard reload

## [5.1.0] - 2026-12-09

### Added

- Skill Search page (`/skills/`): type at least three letters and see your characters with a matching skill, grouped by skill, with trained level and SP; users with `corp_access` or `admin_access` can switch off "Only my characters" to search all visible characters
- Copy button next to the character name in the character table, the skill queue and the skill search, to search the pilot in game
- Test: the English translation template must not contain `_plural` keys or a plain key next to its `_one`/`_other` forms (Weblate reports them as duplicate strings)

### Fixed

- Security (dev only): `i18next-scanner` uses the app's i18next through `overrides` instead of its bundled i18next 23 (GHSA-6jcc-5g8w-32mx); new plural keys get `_one`/`_other` instead of `_plural`; minimatch 11.0.10 (GHSA-3924-r96c-gp9w)
- Migrations depend on `eveonline.0019_v5squash` instead of older migrations that Alliance Auth 6 no longer ships
- Log entries show the calling module again (e.g. `skillfarm.tasks`) instead of `skillfarm.providers` for every message: `AppLogger` names each entry after the module it comes from
- Translations: removed duplicate English keys that Weblate reported as duplicate strings (old non-plural key and `_plural` key next to their `_one`/`_other` keys)

### Changed

- Requires Alliance Auth 5.5 or newer, django-eveonline-sde 2.0 or newer and Python 3.12 or newer
- README: new layout with feature table, screenshot grid, step-by-step installation, permission and settings tables with current defaults and an update guide; translation details for developers moved to CONTRIBUTING.md
- Use the Alliance Auth proxy model `User` instead of Django's original
- Settings: removed `SKILLFARM_LOGGER_USE` and `SKILLFARM_CHAR_MAX_INACTIVE_DAYS`, the app never read them
- Frontend: aa-geuthur-react 2.0.0
- Frontend tests: `setupTests.ts` and `tsconfig.app.json` match the app template (i18n in tests returns the keys without loading the English file, jest-dom types for Vitest)
- CI: checks run only on pull requests and pushes to `master`; the separate PyPI build test workflow is removed, `release.yml` builds the package on release
- CI: Python tests run on 3.12 to 3.14 (3.10 and 3.11 dropped) and also against MySQL 9.7
- pre-commit targets Python 3.12 (pyupgrade, black, blacken-docs, pylint), `tox.ini` no longer lists Python 3.11
- Tests: new tox environment `allianceauth-development` (`make tox-tests-development`) and non-blocking CI job "AA Development" test against Alliance Auth 6 / Django 6
- CI: non-blocking job "AA Migration" upgrades a MariaDB database from the last release on Alliance Auth 5 to the current code on Alliance Auth 6 and checks that the data is kept

## [5.0.0] - 2026-11-24

### Added

- [ADD] Reusable frontend components `OwnerPortrait` (character, corporation and alliance portraits with a fallback icon) and `SyncStatusBadge`, replacing several inline copies.

- [ADD] Frontend hooks per area (`Components/<Area>/Hooks`, `Menu/Hooks`) that hold the queries and mutations of the Administration, Settings, Overview, Dashboard, Modals, Calculator and menu views, plus the shared hooks `useFeedback`, `useCooldown` and `useUserData`.

### Fixed

- [FIX] Counter labels like "Reviewed (n)" no longer use i18next plural keys (`_one`/`_other`), because the number only stands in brackets; translators fill one form instead of up to four identical ones. Existing translations of these nine labels have to be entered again in Weblate

- [FIX] `corp_access` alone no longer allows managing other characters of the own corporation (acknowledge, notification, skill setup, update, delete): it only widens what a user sees, managing stays limited to the own characters unless the user has `admin_access`. The user page of the Overview shows the acknowledge and skill setup buttons to admins only

- [FIX] React Query no longer retries 403, 404 and other 4xx answers three times, so the error shows at once instead of after about seven seconds: `Routing.tsx` uses `createQueryClient` of `aa-geuthur-react` (`^1.7.0`), which retries only network errors and 502/503/504

- [FIX] Basic access is only granted by `basic_access`: every URL of the API now answers 403 without it (`basic_access_required` around the API URLs). Before, 15 of 27 endpoints (`menu/`, Administration, `characters/{id}/…`) did not check it.

> [!WARNING]
> Users with `admin_access` or `corp_access` but without `basic_access` lose access to the API and the pages. Grant them `basic_access` as well.

- [FIX] `char/add/` checks `basic_access` before the token selection and the SSO flow start, not after.

- [FIX] Discord webhook notifications no longer write the webhook URL with its token to the log when sending fails or the retries are exhausted (`thirdparty/discord.py` as in aa-example).

- [FIX] Discord webhook: a `ValueError` or `TypeError` of `dhooks_lite` (e.g. content over 2000 characters) no longer fails the Celery task (which would attach the webhook URL with its token to the log record) and is not retried, because it is raised before any request is sent; `RequestException` and a rejected response are still retried.

- [FIX] Dev dependencies: `minimatch` 11 (Dependabot alert, DoS) via eslint 10.15 and typescript-eslint 8.73 plus an override for `@typescript-eslint/typescript-estree`, and `zod` 4.6.7 (GHSA-mrhx-c7xc-m3w5).

- [FIX] Character table: the extractions column gets its minimum width again, so the badge (e.g. "12 Reviewed") no longer wraps onto two lines (the table ignored `meta.className`).

- [FIX] Character table: the green "Active (%)" badge sits inline after the skill name instead of wrapping as its own block, and the training queue column gets its minimum width again (the table ignored `meta.className`).

- [FIX] Tests no longer share the Redis cache with other processes. `testauth/settings/local.py` gives each test run its own random cache `KEY_PREFIX`. Before, ESI responses cached by a running testauth instance on the same Redis were returned instead of the pook responses. Redis stays the cache backend because Alliance Auth needs `django_redis`.

- [FIX] The per-character lock of `update_character`, `update_char_skills` and `update_char_skillqueue` never worked: `TASK_DEFAULTS_ONCE_CHARACTER` set `once` (key `character_pk`) but not `base=QueueOnce`, so celery_once ignored it and the same character could be updated several times in parallel. `TASK_DEFAULTS_BIND_ONCE_CHARACTER` now builds on `TASK_DEFAULTS_BIND_ONCE` like in aa-example, and a second `apply_async` for the same character is skipped while the first is queued or running. `TASK_DEFAULTS_ONCE_CHARACTER` is removed.

- [FIX] ESI outages and limits did not retry the update tasks: the tasks had no retry at all, and the `UpdateManager` turned every ESI error except `TokenError` into an update status. `update_character`, `update_char_skills` and `update_char_skillqueue` now run with `bind=True` inside the new `retry_task_on_esi_error()` from `providers.py` (with `DOWNTIME_TIMER` and the daily downtime check that raises `DownTimeError`). `_handle_update_exception` raises the errors the task retries on (`ESIErrorLimitException`, `ESIBucketLimitException`, `HTTPServerError` 502/503/504, `RequestError`, `DownTimeError`), checked by the new `is_retryable_esi_error()`. `execute_section` records them as a failed run of the section before raising, so the section shows the error and stays stale until the retry succeeds. Other errors (e.g. HTTP 500 or 404) still end in the update status only.

- [FIX] On phones narrower than 640 px the pages were wider than the screen because of the minimum width of the `aa-react container` of `aa-geuthur-react`. `Routing.tsx` sets `fluidOnSmallScreens` on `AuthBase` (`aa-geuthur-react` 1.2.0), so the container shrinks with the screen.

- [FIX] The pulse animation of the status dot in the character table sync badges had no CSS and never played.

- [FIX] Section headers, the administration inspection header, the status filter and the character tab filter (All, Active Training, …) overflowing the container on small screens; the headers now wrap and the filter buttons scroll horizontally.

- Fixed `make coverage` exiting with 0 when tests failed. The reports are still created, and the target now exits with the status of the test run, or with the status of `coverage report` if the tests passed.

- [FIX] The pulsing menu and tab badges scaled up and down with their number. Only the glow around the badge pulses now.

### Changed

- [CHANGE] Skillfarm Calculator: the monthly reference projections (1-, 12- and 24-month plan) now sit directly below the header, above the price cards.

- [CHANGE] Tests of the app template: `is_retryable_esi_error` and `ESI_RETRY_STATUS_CODES` in `test_providers.py`, exact URLs and HTML (including `display_name`) of the EVE image helpers in `test_helpers_eveonline.py`.

- [CHANGE] `AccessQuerySet` has the shape of the app template (`owned_by_q`, `visible_q`, `manage_q`, `sees_all`, `manages_all`) instead of two copies of the same rule with `assert`; the rules are unchanged and now tested one by one.

- [CHANGE] Node 26 (CI and pre-commit) and updated npm packages (minor and patch, jsdom 31, `@testing-library/jest-dom` 8); `stylelint`, `typescript`, `i18next` and `react-i18next` stay on their major versions.

- [CHANGE] `stylelint` 18 and `stylelint-config-standard` 41; the pre-commit hook now passes its own `node_modules` as `--config-basedir`, because stylelint 18 no longer resolves `extends` from global modules.

- [CHANGE] `i18next` 27 and `react-i18next` 18; when a plural form is missing or empty, `t()` now falls back to `_other` of the same language before English (affects Czech and Slovak `{{count}} Rows` for counts 2 to 4).

- [CHANGE] ESLint enforces the import order React, third party, `@/`, styles (`// AA Skillfarm` group in `frontend/eslint.config.js`); `Main.tsx` keeps the global stylesheets first.

- Internal: The frontend API calls are split by area into `Api/calls/{characters,overview,settings,calculator,administration}.ts`, each with its own query keys, replacing `Api/ApiCalls.ts` and `Api/query.ts`.

- [CHANGE] `helpers/eveonline.py` as in aa-example (portraits and logos of characters, corporations, alliances and types with `display_name`, `get_character_portrait_url` returns an empty string for an invalid ID); `helpers/lazy.py` only keeps `str_normalize_time`. The admin list picture uses the public `character_portrait_url` of Alliance Auth instead of its private function.

- [CHANGE] `GET calculator/` answers missing market prices with 404 and `ErrorSchema` instead of 200 with `error`/`error_message`, which are removed from `CalculatorResponse`.

- [CHANGE] Uniform error format of the API: every error response of an endpoint is an `ErrorSchema` (`{"error": "<text>"}`) in the OpenAPI schema, and every endpoint lists its 403. The Administration audit endpoints (`update/`, `inspect/`, delete) answer 404 for an unknown character with `{"error": "Character not found."}` instead of `{"detail": "Not Found"}`. Status codes are unchanged.

- [CHANGE] The frontend shows the reason the API gives for a failed action (e.g. "Permission Denied") instead of a fixed text (`apiErrorMessage` of `aa-geuthur-react`).

- [CHANGE] Frontend on `aa-geuthur-react` 1.5.0: owner settings (`BaseOwnerSettingsSection`, `UnregisteredModal`) and `OwnerPortrait` come from the package, `Main.tsx` uses `initI18n`, the settings page uses `useUserSettings`, and the design tokens come from the package CSS. On the settings page the section header has rounded corners, the ticker sits closer to the name, a card with a token error is red and the delete dialog is wider; cards with an error pulse now, and "Characters not in Skillfarm" has an icon and a description.

- [CHANGE] Discord notifications moved from `helpers/discord.py` to `thirdparty/discord.py` and aligned with the aa-example building block (webhook sender included, embed colours in the module); behaviour is unchanged.

- [CHANGE] Administration: the status filter uses `FilterButtonGroup` from `aa-geuthur-react` 1.4.0, and the row actions of the audit table are one icon `ButtonGroup` with tooltips.

- [CHANGE] Permissions are defined only in `General.Meta.permissions` (plain tuples, texts now translatable; codenames and texts unchanged; migration `0008_alter_general_permissions` only updates the model options) and checked directly with Django and the full string, e.g. `@permission_required("skillfarm.basic_access")` or `user.has_perm("skillfarm.admin_access")`. `General.Permission`, `General.get_perm`, `has_perm`, `has_any_perm` and the wrappers `has_basic_access`, `is_superuser_only` and `get_own_corporation_id` are removed. The Django views check with `@permission_required`; the Ninja API, the menu hook, the Charlink hook and the access querysets (`visible_to`, `manage_to`) ask `General.objects` (`GeneralManager` in `managers/general.py`, no database queries) with `has_basic_access`, `has_admin_access`, `has_corporation_access`, `has_management_access`, `has_superuser_access` and `get_corporation_scope`. A new test compares every permission string used in code and templates (`<app_label>.<codename>`) with `General.Meta.permissions`.

- [CHANGE] `skillfarm/models/helpers/update_manager.py` follows the update manager of aa-example: `UpdateSectionResult` and `_NeedsUpdate` moved there from `models/general.py`, the new abstract `UpdateStatusBaseModel` holds the status fields, `__str__`, `need_update()` and `reset()`, and `CharacterUpdateSection` builds on the new `UpdateSection` base class. `CharacterUpdateStatus` inherits `UpdateStatusBaseModel` and only defines `owner` (still stored in the column `character_id`) and `section`; fields and table are unchanged, so no migration is needed. The backward-compatible alias `character` for `owner` on `CharacterUpdateStatus` and `UpdateManager` is removed; use `owner`. Update behaviour is unchanged. Tests cover `need_update()` (token error, never run, within and beyond the stale time), `__str__` and the error branch of `_handle_update_exception`.

- [CHANGE] The `AppLogger` is created only once in `skillfarm/providers.py`. The API, helper, management command, manager, model and task modules import it with `from skillfarm.providers import logger` instead of building their own. `views.py`, `models/general.py` and `managers/characterupdatestatus.py` built a logger they never used; it was removed there. Log records now carry the logger name `skillfarm.providers` instead of the module name; the `[Skillfarm]` prefix is unchanged.

- [CHANGE] Language files hold only real translations as Weblate writes them, missing keys fall back to English. The i18next scanner now maintains only `frontend/i18n/en/translation.json`; empty placeholder values were removed from all other languages (cs 330, de 16, es 328, fr-FR 332, it-IT 331, ja 313, ko-KR 313, nl-NL 331, pl-PL 330, ru 329, sk 330, uk 329, zh-Hans 313 entries).

- [CHANGE] Real translations from the unmerged Weblate branch were carried over into `frontend/i18n/<lng>/translation.json`, so none are lost after the switch to empty untranslated strings: Weblate values that are not empty and differ from the English text fill the empty values (de 1, es 47, fr-FR 43, it-IT 44, ja 30, ko-KR 30, nl-NL 28, pl-PL 61, ru 62, uk 62, zh-Hans 30). `cs` and `sk` are new (29 translated values each). The Django `.po` files already contained every Weblate translation.

- [CHANGE] `aa-geuthur-react` raised to `^1.3.0`. The package bundles its own translations and registers them with i18next through `AaReactProvider`, so `Main.tsx` lists only the namespace `translation`, the copies under `skillfarm/static/skillfarm/i18n/<lng>/aa-geuthur-react.json` are removed and `make react-copy-translations` no longer copies them. Untranslated strings in `frontend/i18n/<lng>/translation.json` are empty instead of English (`i18next-scanner` writes the key as value only for `en`); `returnEmptyString: false` shows the English fallback at runtime. Translate on Weblate as before.

- [CHANGE] The shared React base comes from the npm package [`aa-geuthur-react`](https://github.com/Geuthur/aa-geuthur-react) 1.1.0 (BaseTable stack, BaseModal, loaders, `BaseSectionHeader`, menu, `useMenu`, `useUserData`, `useCooldown`, `useFeedback`, `AuthBase`, `ErrorPage`, utils, `createApiClient`, `queryKeys`, styles, ESLint rule `import-headings`). `Routing.tsx` wraps the app in `AaReactProvider`, `Main.tsx` loads the namespace `aa-geuthur-react` next to `translation` and `Styles/index.css` imports `aa-geuthur-react/styles.css` first, `apiClient` is `createApiClient<paths>()`, the app query keys extend the `queryKeys` of the package.

- [CHANGE] Pages use the page layout of the package (`AuthBase`, `aa-react container`, 640 px to 1280 px wide) instead of the own `aa-section` wrapper (up to 128 rem wide).

- [CHANGE] The modals that only show content (skill queue, alts, ESI error, unregistered characters) use the default variant of the shared `BaseModal` and the confirm modals (delete character, skillset setup) `variant="confirm"`; the close button is primary like in the other apps.

- [CHANGE] The `UserData` schema documents the contract of the package; `is_admin`, `is_superuser` and `has_corp_access` stay, the Administration reads them with `useUserData<UserData>()`.

- [CHANGE] Menu links keep the query string of the current page when navigating, like the other apps on the package.

- [CHANGE] The test base class `SkillFarmTestCase` was replaced by `AuthTestCase` with the same structure as in the other AA repos (`NoSocketsTestCase`, `AuthTestCase` with `factory`, `user`, `superuser` and `_middleware_process_request`). The extra attributes `corp`, `user_character`, `superuser_character`, `no_permission_user` and `no_perm_character` are now set up in the tests that use them.

- [CHANGE] The test `UserFactory` now comes from `aa-evesde-factory` instead of a local copy, so generated usernames are unique and can no longer match an existing user such as the superuser of a test class.

- [CHANGE] The test factories (`EveCharacterFactory`, `EveCorporationInfoFactory`, `EveAllianceInfoFactory`, `ItemTypeFactory`, `BaseMetaFactory`, ...) and `add_character_to_user` now come from `aa-evesde-factory`; the duplicated local copies (`testdata/factory.py` and most of `testdata/utils.py`) were removed.

- [CHANGE] Buttons use the Bootstrap 5 variants (`variant`, `size`) with the theme look defined as overrides under `.aa-react` (including `btn-primary` and `btn-sm`); the custom `aa-btn` and `sf-btn` classes were removed.

- [CHANGE] Panels use the react-bootstrap `Card` with the theme look defined as override under `.aa-react .card`; the custom `aa-panel` classes were removed.

- [CHANGE] Layout-only CSS in the CSS modules and global stylesheets was replaced by Bootstrap 5 utility classes, frontend inline styles were replaced by CSS classes (only runtime widths remain inline), and missing `index.ts` files were added.

- [CHANGE] Both menus now share the same query options (5 minutes stale time, one retry, no refetch on window focus).

- [CHANGE] The generated `static/**/manifest.json` is excluded from the end-of-file fixer in the pre-commit configuration.

- [CHANGE] The remaining layout CSS of the tables, table filters, character tab bar, filter bar, badges, settings page and loaders was replaced by Bootstrap 5 utility classes; `cursor: pointer` and `!important` were dropped where Bootstrap already covers them, and the table filter fields share a single `ClearButton` component.

- [CHANGE] ESI compatibility date updated to `2026-08-18`; the OpenAPI spec file was refreshed to match, its name in `providers.py` now follows the date, and `.make/conf.d/eve-esi.mk` was added for `make update-compatibility-date`.

- [CHANGE] The stylelint pre-commit hook now checks the source CSS in `frontend/src/` (built bundles stay excluded); its findings are fixed with equivalent CSS (hex colors as `rgb()`), only Firefox now also shows the panel/card `backdrop-filter`

### Removed

- [REMOVED] Frontend copies of building blocks the package ships since `aa-geuthur-react` 1.5.0 (`Components/Base/OwnerSettings`, `Components/Base/OwnerPortrait`, `Components/Badges`), the unused `Components/Forms/validation.ts`, the own settings query and mutation, and the design tokens and keyframes of `Styles/index.css` that the package provides.

- [REMOVED] Unused frontend CSS: global helper classes (`aa-bg-*`, `aa-color-*`, `aa-status-*`, `sf-modal-*` and others), unused CSS module classes and the unused modules `BaseModal.module.css`, `DeleteCharacterModal.module.css` and `BaseTableForm.module.css`.

- [REMOVED] Unused theme variables (`--aa-*`), the unused classes `aa-badge` and `aa-status-dot` and the unused `BaseModalQuery` mutation hooks (`useApproveMutation`, `useFormApproveMutation`).

- [REMOVED] The unused `helpers/lazy.py` (only `str_normalize_time` was left) and the empty `hooks.py`.

- [REMOVED] The unused static ESI operations `GetUniverseTypesTypeId`, `GetUniverseGroupsGroupId` and `GetUniverseCategoriesCategoryId` from `__operations__`; CCP removes these routes with compatibility date `2026-11-19` in favour of the SDE.

- [REMOVED] Unused backend helpers that built HTML for the update status: `UpdateStatus.bootstrap_icon()`, `UpdateStatus.bootstrap_text_style_class()` and `UpdateStatus.description()`, plus `last_update_status()` of the `CharacterUpdateStatus` manager and queryset, which had no caller. The frontend reads the update status from the API and renders it itself.

- [REMOVE] The copies of the shared modules and their tests: `Components/Base/{BaseTable,BaseModal,Loader,BaseHeader}`, `Menu/`, `Hooks/{useCooldown,useFeedback,useUserData}`, `Utils/{bootsTrap,eveOnline,format,general}`, `Pages/Base.tsx`, `Pages/404.tsx`, `Styles/table.css`, the CSS modules of the BaseTable, loaders and tooltips, `eslint-rules/` and the rules of `Styles/index.css` the package ships (`aa-section`, `aa-menu-badge-pulse`, `aa-nav-danger`); `loadMenu` and `loadUserData` of `Api/ApiCalls.ts` (now in the package).

- [REMOVE] The legacy redirects of the routes `superuser/` and `admin/` to `administration/`; the menu and all links use `administration/`.

## [4.1.0] - 2026-10-25

### Added

- [ADD] Corporations section in the Administration showing a "{count} Unregistered" button per corporation that opens a searchable `UnregisteredModal` with all characters known to Alliance Auth that are not registered in Skillfarm. `corp_access` sees only the own corporation, `admin_access` sees all corporations. New endpoints `GET administration/corporations/` and `GET administration/corporations/{corporation_id}/unregistered/`.
- [ADD] NPC corporations (ID below 10,000,000) are excluded from the Administration corporations list; the unregistered endpoint returns `404` for them.
- [ADD] `General.Permission` (`TextChoices`) with `get_perm`, `has_perm` and `has_any_perm` helpers as central permission API; codenames are unchanged.
- [ADD] `is_superuser` flag in the `GET user/` response so the frontend can show superuser-only actions.
- [ADD] Modular `BaseOwnerSettingsSection` in `SettingsPage` displaying registered characters and missing characters (unregistered alts) with quick-add action link.
- [ADD] Missing characters detection in `GET user/characters/status/` returning `UserCharacterStatusResponse` with `missing_characters`.
- [ADD] Character manual update endpoint `POST characters/{character_id}/update/` with Celery update task dispatch.
- [ADD] Centralized character management into `SettingsPage`: global `Update All` button (with 60s cooldown, `force_refresh=false`), individual character update buttons (`force_refresh=false`), per-character notification toggle, and character deletion modal.
- [ADD] Administration View Unification: 4 top KPI metric cards (`bg-body border-secondary h-100 shadow-sm`) with dynamic "Sync Issues" indicator.
- [ADD] Collapsible Global Task Administration panel with Force Refresh switch (`data-testid="toggle-task-panel"`).
- [ADD] Refactored `AdministrationAuditsTable` from HTML table to TanStack `BaseTable<MainCharacterGroup>` with family group search matching and `X Alts` clickable badge.
- [ADD] `AdministrationAltsModal` (`BaseModal` large) displaying all alts with portrait, corporation, training status, and individual actions (Inspect, Update split dropdown with force refresh, Delete with confirmation).
- [ADD] Administration management endpoints and frontend interface with red navigation badge (`.aa-nav-danger`) and `ShieldAlert` icon.
- [ADD] Comprehensive Administration character audits table displaying all characters, owners, ESI status, SP, and ready extractions with individual inspect, update (normal/force), and delete actions.
- [ADD] `nuqs`-synchronized character inspection view allowing deep-linking and browser navigation (`?inspect=<characterId>`).
- [ADD] Restored `Overview` to the left navigation menu accessible via `visible_to` for authorized users.
- [ADD] Modernized `OverviewPage` using a responsive Card grid layout with search and user statistics.

### Fixed

- [FIX] Unified the capitalization of UI strings: "Disable Notifications", "Enable Notifications" and "Last sync".
- [FIX] Fixed the `import-headings` ESLint rule duplicating comments above the first import on every `--fix` pass, which could grow a file exponentially; added a unit test (`eslint-rules/import-headings.test.mjs`).
- [FIX] Administration corporations list only shows corporations with at least one registered character; corporations without characters in Alliance Auth or without registered characters are hidden.

### Changed

- [CHANGE] Use the typographic ellipsis (`…`) instead of three dots in loading texts and placeholders; the translation keys changed accordingly.
- [CHANGE] The Administration page shows a corporation specific description for users that only have `corp_access`.
- [CHANGE] The "Administration" menu entry is now also visible for users with `corp_access`; they only see the Corporations section of their own corporation, all other Administration features stay restricted to `admin_access` / superusers.
- [CHANGE] The "Add Character" button for missing characters in Settings is now a solid primary button (`btn btn-primary`) instead of an outline button.
- [CHANGE] Removed pulse outline (`aa-order-nav-pulse`) and pulsing dot from the Settings navigation item; the red issue count badge pulses (`aa-menu-badge-pulse`) on ESI errors instead.
- [CHANGE] Removed pulsing button and dot on Overview `OverviewPage` cards; pulse animation is exclusively retained on `Settings` in navigation menu when user characters have errors.
- [CHANGE] Refactored `CharacterDashboard` and `CharacterTable`: removed global update button, row-level update button, notification toggle, and delete action from overview. Overview now strictly retains skill queue inspection, skillset configuration, and status acknowledgements.
- [CHANGE] Renamed the "Superuser" area to "Administration": API paths `superuser/...` and `admin/...` are now `administration/...`, `api/superuser.py` and `api/admin.py` are merged into `api/administration.py`, schemas `Superuser*` are now `Administration*`, and the frontend route is `/administration/` (`/superuser/` and `/admin/` redirect).
- [CHANGE] Administration endpoints and the menu entry are protected by the `skillfarm.admin_access` permission instead of `is_superuser`. Only global update tasks (`administration/update-all/`, `administration/update-prices/`), `force_refresh` and deleting a character audit remain superuser-only; `force_refresh=true` from a non-superuser is rejected with 403.
- [CHANGE] All permission checks use `General.has_perm` / `General.get_perm`; redundant `is_superuser` branches in the access managers were removed.
- [CHANGE] Centralized all permission and access logic in the `General` model (`has_basic_access`, `has_administration_access`, `has_corporation_access`, `has_management_access`, `is_superuser_only`, `get_own_corporation_id`, `get_corporation_scope`); API endpoints, menu, managers and helpers only call these methods. The private helpers in `api/administration.py` were removed, behavior is unchanged.
- [CHANGE] Global Task Administration panel, Force Refresh options and Delete action in the Administration page are only shown to superusers.
- [CHANGE] Aligned the frontend entry files with the other plugins: `main.tsx` is now `Main.tsx`, `App.tsx` is now `Routing.tsx`, `AppName`/`ProjectName` live in `constants.ts`, and the global styles (`index.css`, `skillfarm.css`, former `App.css`) moved to `Styles/`. Removed the unused `AdminPage` (replaced by `AdministrationPage`).
- [CHANGE] ESI error messages in the Administration alts modal are no longer shown inline; the status badge of a character with an error now opens a new `AdministrationErrorModal` (stacked above the alts modal) with the full message.
- [CHANGE] Consolidated the frontend formatting helpers in `Utils/format.ts` (`formatNumber`, `formatCompactNumber`, `formatIsk`, `formatDate`, `formatRelativeTime`, `formatEta`) with a single `en` locale fallback; `renderTooltip` now lives only in `Utils/bootsTrap.tsx` and `renderHtml` in `Utils/general.tsx`. Skill point and ISK values use these helpers instead of ad-hoc `toLocaleString()` calls.
- [CHANGE] Replaced `BaseTable` with the shared implementation from `aa-ledger` (new toolbar, `variant` is now `default` or `light`, table styles moved to `Styles/table.css`). Owner type badges in the settings use the `aa-ledger` colors (`primary` / `info`).
- [CHANGE] The corporations card in the Administration is collapsible like the global task administration (collapsed by default for administrators, expanded for corporation managers).
- [CHANGE] Replaced `pook` with `pookx` in the test dependencies and removed the custom `httpx2` pook interceptor, which `pookx` now provides.

## [4.0.2] - 2026-10-18

### Changed

- Replaced `<main>` and `<section>` layout elements with `react-bootstrap` `Card` and theme-compatible containers across all pages, headers, and settings components.
- Added comprehensive CSS design tokens and theme overrides in `index.css` and `skillfarm.css` for full Flatly and Darkly Alliance Auth compatibility.

## [4.0.1] - 2026-10-12

### Added

- **`UpdateManagerMixin` & Dynamic Relation Detection**: Added `UpdateManagerMixin` to streamline model-level update management and dynamically resolve owner relations across status models.
- **User-Grouped Character Updates**: Added `update_user_characters` task and updated `update_all_skillfarm` to group characters by user so mains and alts update consistently together.
- **Alt Character Cascading**: Added `update_alts` support to `update_character` to synchronize other active characters of the same user.

### Fixed

- **Token Error Handling**: Added `NOT_FOUND` (404) to token error checks, ensuring "Character not found" ESI responses correctly trigger token/permission updates.

### Changed

- **Modular Update Manager**: Encapsulated section discovery (`get_sections_to_update`) and execution (`execute_section`) inside `UpdateManager`, removing boilerplate orchestration from tasks.
- **Standardized Owner Field**: Standardized `CharacterUpdateStatus` foreign key to `owner` (with `db_column='character_id'` and compatibility property), eliminating dynamic reflection methods (`_get_owner_field_name`, `_owner_filter`).
- **Direct Task Execution**: Executed character audit update sections sequentially and directly in-process instead of subtask chaining.
- **Graceful ESI 304 & 5xx Handling**: Handled HTTP 304 Not Modified without raising errors and gracefully caught ESI 5xx/RequestError without flagging false token errors.
- **Freshness Evaluation**: Evaluated `need_update` based on `last_run_finished_at` to prevent repeated polling when ESI responses are not modified.

## [4.0.0] - 2026-10-06

### Added

- **React Single-Page Application**: Complete user interface redesign for the character dashboard, skill training queues, profit calculator, user overview, and settings using the Alliance Auth design system.
- **Skill Training Alerts**: Prominent alert banner highlighting characters with paused or inactive skill training queues.
- **Review & Acknowledgment Workflow**: "Acknowledged" review state for skill extractions and paused queues, including individual character and bulk acknowledgment actions.
- **Flexible Filter Controls**: Quick filtering by training queue status (all, training, paused) and extraction status (all, pending, acknowledged, none), complete with an active training counter.
- **Extraction Visual Indicator**: Subtle animated pulsing effect on status icons for pending, unacknowledged skill extractions.
- **User Overview for Leadership**: Dedicated overview menu with member lists and per-user character detail pages for leadership with corporation or administrator permissions.
- **Notification Settings**: User settings page with a personal opt-out toggle for Skillfarm notifications.
- **Interactive Tables**: Sortable, paginated tables for character lists, member overviews, and the profit calculator.

### Changed

- **Smart Alert Handling**: Inactive training alert banner automatically hides once all paused characters have been acknowledged.
- **Status Badges & Visual Clarity**: Acknowledged paused characters display in a muted gray style, keeping unacknowledged paused characters clearly highlighted in amber.
- **Enhanced Permission Scoping**: Dashboard and bulk actions operate strictly on characters owned by the current user, while administrative actions on other users' characters are validated against management permissions.
- **Notification Suppression**: Suppressed duplicate notifications for skill extractions that have already been acknowledged.
- **Workflow Improvement**: Adding a new character now redirects directly back to the dashboard.

### Fixed

- Fixed corporation permission scoping to accurately resolve member characters.
- Fixed calculation errors and edge cases in the profit calculator when skill queue entries have undefined completion dates.

### Removed

- Removed legacy server-rendered Django templates and outdated views in favor of the React single-page application.

## [3.1.0] - 2026-08-03

### Added

- `Pook` package that provides a more efficient approach to handling ESI calls at the http level.
- Tox `USE_MYSQL` Env for Test purposes
- Support Python 3.14

### Fixed

- AttributeError in Permission Model since AAv5.2

### Changed

- `DownTimeError` Will no longer send out warning logs
- Modernized Test Enviroment
- pin `allianceauth` to `>=5.2`
- Update Authentication Foreign from AA v5.2
- update ESI compatibility date to latest "2026-07-21"
- Updated Pre-Commit Dependencies & GitHub Workflow

### Removed

- Unnecessary properties
- DataTable v2 (use AAv5 DT2)
- `django-esi` dependency is already required for AAv5.

## [3.0.0] - 2026-05-08

> [!IMPORTANT]
>
> This Release needs at least Alliance Auth v5
> Please make sure to update your Alliance Auth before you install this APP

### Added

- Downtime Checker for ESI Tasks
- Compatibility to Alliance Auth v5

### Removed

- Compatibility to Alliance Auth v4

## [2.0.0] - 2026-02-27

### Changed

- Operational code has been refactored to use `django-eveonline-sde` for all static EVE data. This change requires a manual SDE import via management command post-update. Ensure this command is executed to maintain application stability and functionality.

> [!IMPORTANT]
>
> Please note that this release involves structural dependency changes.
> To avoid any service disruptions, it is essential to read the update manual prior to performing the upgrade.

### Update Instructions

After isntalling this version, you need to modify `INSTALLED_APPS` in your `local.py`

```python
INSTALLED_APPS = [
    # other apps
    "eve_sde",  # only if it not already existing
    "skillfarm",
    # other apps?
]

# This line is right below the `INSTALLED_APPS` list, if not already exist!
INSTALLED_APPS = ["modeltranslation"] + INSTALLED_APPS
```

Add the following new task to ensure the SDE data is kept up to date.

```python
if "eve_sde" in INSTALLED_APPS:
    # Run at 12:00 UTC each day
    CELERYBEAT_SCHEDULE["EVE SDE :: Check for SDE Updates"] = {
        "task": "eve_sde.tasks.check_for_sde_updates",
        "schedule": crontab(minute="0", hour="12"),
    }
```

After running migrations, make sure to run the following commands to import the SDE data into your database.

```shell
python manage.py migrate eve_sde
python manage.py esde_load_sde
```

Migrate the app and collect static.

```shell
python manage.py migrate skillfarm
python manage.py skillfarm_load_prices
python manage.py collectstatic --noinput
```

Restart your Auth via `supervisor` after running these commands

## [1.0.5] - 2026-02-23

### Added

- Mark as Read for Inactive Characters
- `is_orphan` Property to check if a Character is not owned anymore
- `character_ownership` Property for checking ownership
- add tests for perform_update_status handling token and HTTPServer errors
- optimized `get_token` function

### Changed

- Update skillfarm task schedule from crontab to 1800 seconds
- Enhanced task logic to skip updates for orphan characters.
- Update `django-esi` Stub
- Handle RequestError in retry_task_on_esi_error function

### Removed

- remove unused import and handle HTTPServerError in SkillFarmAudit
- HTTPServerError Catch it is now handled by `retry_task_on_esi_error`

## [1.0.4] - 2025-12-22

### Added

- Translation for DataTable
- OpenAPI ESIStub Class
- exception handling for missing main character in skillfarm notifications
- SkillFarmTestCase with preloaded test data and request factory setup
- implement AppLogger and retry_task_on_esi_error for enhanced logging and error handling

### Changed

- Updated Translations
- Moved SkillInfo Modal to Actions
- Added DataTable v2 [Version 2.3.5](https://cdn.datatables.net/2.3.5/)
  - `ColumnControl` Extensions [Docs](https://datatables.net/extensions/columncontrol/)
  - `FixedHeader` Extensions [Docs](https://datatables.net/extensions/fixedheader/)
- Refactored JS Structure
  - Optimized Modal System
  - Optimized DataTable Structure
  - Unified Modal Structure
  - Unified Settings Structure
  - Unified DataTable Structure
- Optimized Settings System
  - Added Locale
  - Added DataTable Settings
- Refactored Template Structure
- Refactored Ajax Views
  - Optimized Structure
- use AA `numberFomatter` for Currency
- Overhaul Test Enviroment
  - SkillFarm TestCase Class
  - Doc String optimization
- moved `skillfarm` view to `index`
- simplify character_id retrieval in index view
- rename and update character retrieval functions for clarity and improved documentation
- refactor app_settings to use Django settings instead of app_utils

### Removed

- blank and null options from EveTypePrice name field for stricter validation
- `allianceauth-app-utils` dependency
- unused ESI-related functions and imports from decorators.py
- unused EVE Online and Fuzzwork API settings from app_settings
- unused add_info_to_context function
- unused custom exception classes from errors.py

## [1.0.3] - 2025-11-16

### Changed

- Downgrade `allianceauth-app-utils` to `>=1.30`

## [1.0.2] - 2025-11-13

### Changed

- Updated dependency `allianceauth-app-utils` to `2b2`

### Removed

- csrf arg from `django-ninja`
- `django-ninja` dependency pin `<1.5`
- allow-direct-references

## [1.0.1] - 2025-11-13

### Added

- Temporary pin `django-ninja` to `django-ninja<=1.5`
  - https://github.com/vitalik/django-ninja/pull/1524

## [1.0.0] - 2025-11-13

### Changed

- Switch to OPENAPI3 ESI Client
  - Dependency `django-esi` set to `>=8,<9`
  - Dependency `allianceauth-app-utils` set to `2b1`
- Updated dependencies
  - Dependency `django-eveuniverse` set to `>=1.6`
- Updated README url for translations
- Refactored API
- Updated loading spinner image
- Optimized Python HTML functions
- Updated Application Tests

### Added

- SkillfarmAudit Model
  - `get_skillqueue` property
  - `get_skills` property
  - `get_skillsetup` property
  - `is_filtered` property
  - `is_skill_ready` property
  - `is_skillqueue_ready` property
  - `notification_icon` property
  - `extraction_icon` property

### Removed

- Own Context Classes
- ESI Response Debug Logs

## [1.0.0-beta.1] - 2025-11-03

> [!CAUTION]
>
> This is a BETA version, not intended for production use!
> Please test it in a test environment first and [report any issues].

### Changed

- Switch to OPENAPI3 ESI Client
- Updated dependencies
- Updated README url for translations
- Refactored API
- loading spinner image
- optimized Python HTML functions

### Added

- SkillfarmAudit Model
  - `get_skillqueue` property
  - `get_skills` property
  - `get_skillsetup` property
  - `is_filtered` property
  - `is_skill_ready` property
  - `is_skillqueue_ready` property
  - `notification_icon` property
  - `extraction_icon` property

## [0.5.8] - 2025-10-21

### Added

- Release Workflow

### Changed

- Updated Makefile System
- Updated Translations
- Updated Contributing
- Updated README
- Optimized ESI Status Check

## [0.5.7] - 2025-10-07

### Changed

- [Enhance ESI availability check with locking mechanism to avoid hammering Endpoint](https://github.com/Geuthur/aa-skillfarm/commit/7f7b28945a49ebedba1c933a4bcf68c73ef5f162)
- Updated `npm`

## [0.5.6] - 2025-08-21

### Changed

- Optimized Search System by using SlimSelect Lib
- Filtered SkillSet now Ordered by ASC

### Removed

- Cache Buster

## [0.5.5] - 2025-07-11

### Added

- `django-esi` dependency

### Changed

- Use `django-esi` new User Agent Guidelines

## [0.5.4] - 2025-05-12

### Added

- Update Section System - Inspired by @\[[Eric Kalkoken](https://gitlab.com/ErikKalkoken/)\]
  - TokenError Handler
  - HTTPInternalServerError, HTTPGatewayTimeoutError Handler
  - Update Section retrieves information between Etag System (Not Updating if NotModified)
  - Disable Update on Token Error
  - Update Information
  - Update Issues Badge
- Disable Characters with no Owner
- Add Update Status to Skillfarm View
- Admin Menu (superuser only)

### Changed

- Make `README` logger settings optional
- Use app_utils `LoggerAddTag` Logger System
- Task System
  - Refactor Tasks
- Update Interval to 15 Minutes
- Stale to 30 Minutes
- Refactor Managers
  - Characterskill Manager
  - Skillfarmaudit Manager
  - Skillqueue Manager
- Optimized Skillfarm API
- Remove Character ID req. for navigation

### Removed

- own `get_extension_logger`

## [0.5.3] - 2025-05-02

### Added

- Discord Notification System
- Isort
- Dependbot

### Changed

- Update PyProject
- Updates deps

### Fixed

- Testing Issues in github

## [0.5.2] - 2025-04-03

### Added

- Delete Character Button

### Fixed

- No Notification Issue

## [0.5.1.2] - 2025-03-24

### Fixed

- skillfarm_load_prices Command

## [0.5.1] - 2025-02-24

> [!WARNING]
> Market Price System changed please visit the `README.md`

### Added

- EveTypePrice Model
- `skillfarm_load_prices` command
- `SKILLFARM_PRICE_SOURCE_ID` Settings
- Tests
  - Commands

### Changed

- Tests
  - Tasks
- Skillfarm Calculator Prices now used from EveTypePrice
- Update German Translation
- Update README

## Fixed

- All finished Skills are notificated instead of only filtered [#15](https://github.com/Geuthur/aa-skillfarm/issues/15)

______________________________________________________________________

##### Command

To use the new command you can execute:

```shell
python manage.py skillfarm_load_prices
```

This will load all necessary prices

##### Price Updates

- Prices are based on Jita 4-4 Station and can be changed with the `SKILLFARM_PRICE_SOURCE_ID` config
  Visit [Fuzzwork API](https://market.fuzzwork.co.uk/api/) to see supported IDs

## [0.5.0] - 2025-02-22

### Added

- Alliance Auth
  - Use `django_sri` hash integrity by [@ppfeuer](https://github.com/ppfeufer)
    - Min. requirements: Alliance Auth >= 4.6.0
- Models
  - `name` field to all models
  - `has_no_skillqueue` and `last_check` to SkillQueue model
- API
  - Progressbar, Skills, Skillqueue helper
  - SkillSet API Endpoint
- Forms
  - SkillSetForm
  - ConfirmForm
- Interactive Button System
- EveMarketPrice Data Fetch if not exist
- Admin Site for Characters
- JavsScript
  - `calculator.js`
  - `skillfarm-confirm.js`
  - `skillfarm-skillset.js`
  - `modal-system.js`
  - `overview.js`

### Fixed

- Skillfarm Notification only sent one Character per Main Character should be all Characters that finished a skill.
- old `voicesofwar` permission view error [#13](https://github.com/Geuthur/aa-skillfarm/issues/13)

### Changed

- Skillfarm CSS
  - table hover
  - table striped
- Refactor Templates Structure
- Refactor API Endpoints
- Refactor Views
- Refactor Javascript
- Button Generation handled by Python
- Moved X-Editable to `libs` folder
- Overview Design
- etag name from `etag` to `skillfarm`
- Models
  - renamed `skillfarmaudit.py` to `skillfarm.py`
  - `SkillFarmSetup` moved to `skillfarm.py`
  - `CharacterSkillqueueEntry` moved to `skillfarm.py`
  - `CharacterSkill` moved to `skillfarm.py`

### Removed

- Unnecessary Functions
- Single Character View
- Unnecessary Templates
- Django 4.0 Supprt
- Activity Switcher

## [0.3.4.1] - 2025-01-18

### Changed

- force_refresh from true to false in `update_character_skillfarm` task
- All JS moved to js folder

### Fixed

- SKillqueue Extraction Ready Bool are true if Skill is 4 instead of 5

## [0.3.4] - 2025-01-17

### Added

- Skillqueue hint if Skill is maybe Extraction ready
- ESI Information hint for Updating SkillQueue
- Skillqueue Extraction Notification
- German Translation

### Changed

- Changed Skill Task log Information from debug to info
- Notification Checker Task improved

### Fixed

- Character are not displayed in some cases #10
- Skillfarm Notification Task not reset Notification Cooldown

## [0.3.3] - 2024-11-25

### Added

- Char Link integration.

### Changed

- Inactive characters are now updated normally instead of never.
- Inactive characters are now automaticly moved to Inactive Tab.
- Removed the Status Switch button cause it now automaticly set inactive chars, the code will stay and will be removed in future.

### Fixed

- Skillqueue not updating correctly.
- Missing Set new ETag Header on not modified error
- bootstrap editable wrong path
- missing `bootstrap editable` CSS

## [0.3.2] - 2024-11-09 - HOTFIX

### Fixed

- Template Tag Error

## [0.3.1] - 2024-10-23

### Added

- Skill Extraction Checker
- FInished Skill Checker
- Notification System
- Activity Switcher
- Inactive Character Table

### Changed

- Skilltraining Bool now handled by geuthuris_active property
- JS ´No Active Training´ function to new is_active property
- Add Character init force update
- CSS Improvments
- Update only active characters

### Fixed

- ChararcterQueue is_active property not working correctly
- Last Update was not implemented to new system
- Skillfarm Overview error
- Missing Models in init
- Empty Queue not be deleted

## [0.3.0] - 2024-10-21

### Fixed

- EveMarketPrice Error on Skillfarm Calculator
- Wrong CSS Design on Skillfarm Calculator

### Added

- CharaccterSkill Model
- CharacterQueue Model
- EveMarketPrice Error Handler for Skillfarm Calculator

### Removed

- Memeberaudit dependency

## [0.1.4] - 2024-09-26

### Fixed

- Progress Bar not shown correctly if Date is over the End Date
- API Crash if memberaudit has no update

### Changed

- Progress Bar calculate in first step per skillpoints if the system detect something is wrong it calculate per date
- Add Step 0 Check dependencies are installed to README

## [0.1.3] - 2024-09-26

### Fixed

- Migration missing

## [0.1.2] - 2024-09-22

### Added

- Skillfarm
  - Skill Extraktion Icon
  - Info Button Color change when Skill Extraktion is ready

### Fixed

- Skillfarm Progressbar
  - Display more then 100%
  - If no Filter is active display 0%
  - Shows `No Active Training` although active training is in progress

### Changed

- Skillfarm API
  - Performance Optimations
  - Added Skillqueue & Skillqueue Filtered

## [0.1.1] - 2024-09-22

### Added

- Scopes
  - esi-skills.read_skills.v1
  - esi-skills.read_skillqueue.v1

## [0.1.0] - 2024-09-21

### Added

- Initial public release

<!-- Links -->

[1.0.0]: https://github.com/Geuthur/aa-skillfarm/compare/v0.5.8...v1.0.0 "1.0.0"
[1.0.0-beta.1]: https://github.com/Geuthur/aa-skillfarm/compare/v0.5.8...v1.0.0-beta.1 "1.0.0-beta.1"
[1.0.1]: https://github.com/Geuthur/aa-skillfarm/compare/v1.0.0...v1.0.1 "1.0.1"
[1.0.2]: https://github.com/Geuthur/aa-skillfarm/compare/v1.0.1...v1.0.2 "1.0.2"
[1.0.3]: https://github.com/Geuthur/aa-skillfarm/compare/v1.0.2...v1.0.3 "1.0.3"
[1.0.4]: https://github.com/Geuthur/aa-skillfarm/compare/v1.0.3...v1.0.4 "1.0.4"
[1.0.5]: https://github.com/Geuthur/aa-skillfarm/compare/v1.0.4...v1.0.5 "1.0.5"
[2.0.0]: https://github.com/Geuthur/aa-skillfarm/compare/v1.0.5...v2.0.0 "2.0.0"
[3.0.0]: https://github.com/Geuthur/aa-skillfarm/compare/v2.0.0...v2.0.1 "3.0.0"
[3.1.0]: https://github.com/Geuthur/aa-skillfarm/compare/v3.0.0...v3.1.0 "3.1.0"
[4.0.0]: https://github.com/Geuthur/aa-skillfarm/compare/v3.1.0...v4.0.0 "v4.0.0"
[4.0.1]: https://github.com/Geuthur/aa-skillfarm/compare/v4.0.0...v4.0.1 "v4.0.1"
[4.0.2]: https://github.com/Geuthur/aa-skillfarm/compare/v4.0.1...v4.0.2 "v4.0.2"
[4.1.0]: https://github.com/Geuthur/aa-skillfarm/compare/v4.0.2...v4.1.0 "v4.1.0"
[5.0.0]: https://github.com/Geuthur/aa-skillfarm/compare/v4.1.0...v5.0.0 "v5.0.0"
[5.1.0]: https://github.com/Geuthur/aa-skillfarm/compare/v5.0.0...v5.1.0 "v5.1.0"
[5.2.0]: https://github.com/Geuthur/aa-skillfarm/compare/v5.1.0...v5.2.0 "v5.2.0"
[5.2.1]: https://github.com/Geuthur/aa-skillfarm/compare/v5.2.0...v5.2.1 "v5.2.1"
[5.2.2]: https://github.com/Geuthur/aa-skillfarm/compare/v5.2.1...v5.2.2 "v5.2.2"
[in development]: https://github.com/Geuthur/aa-skillfarm/compare/v5.2.2...HEAD "In Development"
[report any issues]: https://github.com/Geuthur/aa-skillfarm/issues "report any issues"
