# Mehr Panel

A Laravel package for managing an admin panel.

## Installation

1. Install the package via Composer:

   ```bash
   composer require mehr-panel/mehr-panel
   ```

   or for update

   ```bash
   composer require tir/mehr-panel:12.8.86
   ```

2. Publish the configuration file (optional, to customize prefixes):

   ```bash
   php artisan vendor:publish --tag=mehr-panel-config
   ```

   Missing `MEHR_PANEL_*` keys are **merged** from the package `react/.env.example` into **`.env.example` only** (existing keys are never overwritten; `.env` is not modified). Same merge runs after `vendor:publish --tag=mehr-panel`. Manual run:

   ```bash
   php artisan mehr-panel:merge-env
   ```

3. Publish assets:

   ```bash
   php artisan vendor:publish --tag=mehr-panel --force
   ```

   React sources are copied to `resources/admin/` via `mehr-panel:publish-react` (runs automatically after that command). **`.env` files under `src/react/` are not published** to `resources/admin`. Copy needed `MEHR_PANEL_*` values from `.env.example` into your `.env` (or set them yourself).

   To refresh React assets alone:

   ```bash
   php artisan mehr-panel:publish-react --force
   ```

4. Publish customization files (optional):

   ```bash
   php artisan vendor:publish --tag=mehr-panel-customize
   ```

5. Merge package `package.json` into the application `package.json`:

   ```bash
   php artisan mehr-panel:merge-package
   ```

   To overwrite existing values in the application `package.json`:

   ```bash
   php artisan mehr-panel:merge-package --override
   ```

6. Install frontend dependencies:

   ```bash
   npm install
   ```

7. Build assets for production:
   ```bash
   npm run build
   ```

## Configuration

To customize the URL prefixes for the admin panel, you can either:

- Edit the `config/mehr-panel.php` file after publishing it.
- Set the `MEHR_PANEL_PREFIX` environment variable in your `.env` file.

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

Override defaults in `config/mehr-panel.php` after `vendor:publish --tag=mehr-panel-config`. If you use `php artisan config:cache`, reload config after changing `.env`.

For standalone frontend dev inside the package (`src/react` without Laravel), use the same `MEHR_PANEL_*` names in `src/react/.env` (Vite `envPrefix` is `MEHR_PANEL_` only).

### Configuration File

The `config/mehr-panel.php` file contains:

```php
<?php
return [
    'panel' => [
        'prefix' => array_filter(explode(',', env('MEHR_PANEL_PREFIX', 'admin'))),
    ],
    'frontend' => [
        // keys mirror MEHR_PANEL_* — see vendor package or publish --tag=mehr-panel-config
    ],
];
```

## Customization

To override styles, create a `custom.scss` file in the `/admin/assets/` directory after publishing assets.

## Routes

The admin panel is accessible at `/{prefix}` for each prefix defined in the `panel.prefix` array (default: `admin`). For example, if `MEHR_PANEL_PREFIX=admin,dashboard` is set in `.env`, the admin panel will be available at both `/admin` and `/dashboard`.
