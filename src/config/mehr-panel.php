<?php

return [
    'panel' => [
        'prefix' => array_filter(explode(',', env('MEHR_PANEL_PREFIX', 'admin'))),
    ],

    /**
     * Injected into the React app via `dashboard` blade as `window.__MEHR_PANEL_CONFIG__`.
     * Keys are camelCase for the frontend. Source: `MEHR_PANEL_*` in the Laravel `.env`.
     */
    'frontend' => [
        'locales' => filled(env('MEHR_PANEL_LOCALES'))
            ? env('MEHR_PANEL_LOCALES')
            : 'en,de,fa',
        'defaultLang' => env('MEHR_PANEL_DEFAULT_LANG', 'en'),
        'apiBaseUrl' => env('MEHR_PANEL_API_BASE_URL', '/api/v1'),
        'storage' => env('MEHR_PANEL_API_STORAGE', '/storage'),
        'tinyemcApiKey' => env('MEHR_PANEL_TINYEMC'),
        'indexView' => env('MEHR_PANEL_INDEX_VIEW', 'table'),
        'interactionCharacter' => env('MEHR_PANEL_INTERACTION_CHARACTER', 'id'),
        'vapidPublicKey' => env('MEHR_PANEL_VAPID_PUBLIC_KEY', ''),
    ],
];