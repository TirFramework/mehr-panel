<?php

namespace Tir\MehrPanel\Console;

use Illuminate\Console\Command;

class PublishMehrPanelCommand extends Command
{
    protected $signature = 'mehr-panel:publish
        {--force : Overwrite existing published files}';

    protected $description = 'Publish panel assets (vite, public, rules), React sources, .env.example keys, and package.json deps.';

    public function handle(): int
    {
        $params = [
            '--tag' => 'mehr-panel',
        ];

        if ($this->option('force')) {
            $params['--force'] = true;
        }

        $exit = $this->call('vendor:publish', $params);

        if ($exit !== static::SUCCESS) {
            return $exit;
        }

        // Nested vendor:publish does not dispatch CommandFinished, so publish-react is not hooked here.
        $reactParams = [];
        if ($this->option('force')) {
            $reactParams['--force'] = true;
        }

        return $this->call('mehr-panel:publish-react', $reactParams);
    }
}