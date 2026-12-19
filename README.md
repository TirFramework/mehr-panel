# Mehr Panel

A Laravel package for managing an admin panel.

## Installation

1. Install the package via Composer:

   ```bash
   composer require mehr-panel/mehr-panel
   ```

   or for update

   ```bash
   composer require tir/mehr-panel:12.8.95
   ```

2. Publish assets (initial setup):

   ```bash
   php artisan mehr-panel:publish --force
   ```

   Same as `vendor:publish --tag=mehr-panel --force`. After tagged assets are published, `mehr-panel:publish-react` runs automatically: React sources go to `resources/admin/`; missing `MEHR_PANEL_*` keys are merged into **`.env` and `.env.example`** (existing keys are not overwritten); frontend deps from **`react/package.json`** are merged into the application root **`package.json`** (existing keys are not overwritten unless you run merge with `--override`). **`.env` files under `react/` are not copied** to `resources/admin`.

   To refresh React assets and re-run env + `package.json` merge alone:

   ```bash
   php artisan mehr-panel:publish-react --force
   ```

   Env / `package.json` merge only (no React file copy; both also run automatically during `mehr-panel:publish`):

   ```bash
   php artisan mehr-panel:merge-env
   php artisan mehr-panel:merge-package
   ```

   To replace conflicting dependency versions in `package.json`:

   ```bash
   php artisan mehr-panel:merge-package --override
   ```

   **Package maintainers** (before release): keep `src/react/package.json` and `src/package.json` in sync yourself. `src/package.json` should also include Laravel Vite extras (`concurrently`, `laravel-vite-plugin`). Run `npm install` in `src/react` and/or `src` as needed.

3. Publish customization files (optional):

   ```bash
   php artisan vendor:publish --tag=mehr-panel-customize
   ```

4. Install frontend dependencies:

   ```bash
   npm install
   ```

5. Build assets for production:
   ```bash
   npm run build
   ```

## Configuration

To customize the URL prefixes for the admin panel, set `MEHR_PANEL_PREFIX` in your `.env` file (config is loaded from the package via `mergeConfigFrom`).

Example in `.env`:

```env
MEHR_PANEL_PREFIX=admin,dashboard
```

This will make the admin panel accessible at both `/admin` and `/dashboard`. If not set, the default prefix is `admin`.

### Frontend (React) settings

After publish, panel UI options are read from the **Laravel root `.env`** with the `MEHR_PANEL_` prefix. They are exposed to the browser at runtime via `config('mehr-panel.frontend')` in the panel blade.

| Variable                           | Purpose                                                 |
| ---------------------------------- | ------------------------------------------------------- |
| `MEHR_PANEL_LOCALES`               | Comma-separated UI languages (`en`, `de`, `fa`)         |
| `MEHR_PANEL_DEFAULT_LANG`          | Default locale (must be listed in `MEHR_PANEL_LOCALES`) |
| `MEHR_PANEL_API_BASE_URL`          | API base URL (default `/api/v1`)                        |
| `MEHR_PANEL_API_STORAGE`           | Public storage path (default `/storage`)                |
| `MEHR_PANEL_INDEX_VIEW`            | Default index view: `table` or `list`                   |
| `MEHR_PANEL_VAPID_PUBLIC_KEY`      | Web Push public key                                     |
| `MEHR_PANEL_TINYEMC`               | TinyMCE key                                             |
| `MEHR_PANEL_INTERACTION_CHARACTER` | Row id field name (default `id`)                        |

Example:

```env
MEHR_PANEL_LOCALES=fa,en
MEHR_PANEL_DEFAULT_LANG=fa
MEHR_PANEL_API_BASE_URL=https://example.test/api/v1
```

If you use `php artisan config:cache`, run it again after changing `.env`.

### Panel language (server)

`GET /mehr-panel` should return the user’s `lang` (as in `ProvidesPanelShell` in host apps). When the user picks a language in the switcher, the panel sends **`PUT …/user-settings`** with body `{ "panel_lang": "fa" }` (requires an API token). Implement that route on the host (e.g. update `user_settings.panel_lang`) so backend locale, menus, and validation stay in sync. If the route is missing (404), the UI still uses `localStorage` only.

### Saved index views (optional)

The index export menu always includes **Save view**. A views dropdown appears before search once `GET /mehr-panel` returns a **`views`** payload (keyed by module or a flat list with `module`).

Supported `views` shapes:

```json
{
  "views": {
    "orders": [
      {
        "id": 1,
        "name": "Active",
        "color": "#1677ff",
        "filters": {},
        "search": null,
        "sorter": {},
        "columns": ["id", "status"]
      }
    ]
  }
}
```

or a flat array of views that each include `"module"`.

Saving posts to **`POST /mehr-panel`** with:

```json
{
  "view": {
    "module": "orders",
    "name": "Active",
    "color": "#1677ff",
    "filters": {},
    "search": null,
    "sorter": {},
    "columns": ["id", "status"]
  }
}
```

Deleting a view posts to the same endpoint:

```json
{
  "delete_view": {
    "module": "orders",
    "id": 1,
    "name": "Active",
    "key": "1"
  }
}
```

Pagination (`current` / `pageSize`) is not stored. Prefer returning an updated `views` object in the POST response so the UI can refresh without an extra GET.

For standalone frontend dev inside the package (`src/react` without Laravel), use the same `MEHR_PANEL_*` names in `src/react/.env` (Vite `envPrefix` is `MEHR_PANEL_` only).

### Configuration source

Package config lives at `vendor/.../config/mehr-panel.php` and is merged at runtime. All overrides go through `MEHR_PANEL_*` in `.env` unless you add your own `config/mehr-panel.php` in the app (advanced).

## Customization

To override styles, create a `custom.scss` file in the `/admin/assets/` directory after publishing assets.

## Routes

The admin panel is accessible at `/{prefix}` for each prefix defined in the `panel.prefix` array (default: `admin`). For example, if `MEHR_PANEL_PREFIX=admin,dashboard` is set in `.env`, the admin panel will be available at both `/admin` and `/dashboard`.
