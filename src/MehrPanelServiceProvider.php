<?php

namespace Tir\MehrPanel;


use Illuminate\Console\Events\CommandFinished;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Tir\MehrPanel\Console\MergeEnvCommand;
use Tir\MehrPanel\Console\MergePackageJsonCommand;
use Tir\MehrPanel\Console\PublishReactAssetsCommand;
use Tir\MehrPanel\Console\VendorPublishEnvHook;
use Tir\MehrPanel\Console\VendorPublishReactHook;

class MehrPanelServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     *
     * @return void
     */

    public function register()
    {

        $this->mergeConfigFrom(
            __DIR__ . '/config/mehr-panel.php',
            'mehr-panel'
        );
    }

    /**
     * Bootstrap any application services.
     *
     * @return void
     */
    public function boot()
    {

        if ($this->app->runningInConsole()) {
            $this->commands([
                MergeEnvCommand::class,
                MergePackageJsonCommand::class,
                PublishReactAssetsCommand::class,
            ]);

            Event::listen(CommandFinished::class, [VendorPublishReactHook::class, 'handle']);
            Event::listen(CommandFinished::class, [VendorPublishEnvHook::class, 'handle']);
        }

        $this->loadRoutesFrom(__DIR__ . '/Routes/web.php');

        $this->loadViewsFrom(__DIR__ . '/Resources/Views', 'mehr-panel');

        // $this->loadTranslationsFrom(__DIR__ . '/Resources/Lang/', 'first-panel');

        $this->publishes([
            __DIR__ . '/vite.config.js' => base_path('vite.config.js'),
            __DIR__ . '/vite-helpers.js' => base_path('vite-helpers.js'),
            __DIR__ . '/public' => base_path('public'),
            // Cursor rule for AI agents in the consuming Laravel app
            __DIR__ . '/react/.cursor/rules/panel-overrides.mdc' => base_path('.cursor/rules/mehr-panel-overrides.mdc'),
        ], 'mehr-panel');

        $this->publishes([
            __DIR__ . '/custom.css' => base_path('resources/admin/src/assets/custom.css'),
            __DIR__ . '/dashboard.jsx' => base_path('resources/admin/src/dynamic-pages/dashboard.jsx'),
            __DIR__ . '/CustomTopHeader.jsx' => base_path('resources/admin/src/dynamic-layouts/CustomTopHeader.jsx'),
        ], 'mehr-panel-customize');

        $this->publishes([
            __DIR__ . '/config/mehr-panel.php' => config_path('mehr-panel.php'),
        ], 'mehr-panel-config');
    }
}
