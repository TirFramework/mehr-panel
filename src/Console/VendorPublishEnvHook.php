<?php

namespace Tir\MehrPanel\Console;

use Illuminate\Console\Events\CommandFinished;
use Illuminate\Support\Facades\Artisan;

class VendorPublishEnvHook
{
    private const TAGS = ['mehr-panel', 'mehr-panel-config'];

    public function handle(CommandFinished $event): void
    {
        if ($event->exitCode !== 0 || $event->command !== 'vendor:publish') {
            return;
        }

        $tag = $event->input->getOption('tag');

        if ($tag !== null && $tag !== '' && ! in_array($tag, self::TAGS, true)) {
            return;
        }

        Artisan::call('mehr-panel:merge-env');

        $output = trim(Artisan::output());
        if ($output !== '') {
            $event->output->writeln($output);
        }
    }
}