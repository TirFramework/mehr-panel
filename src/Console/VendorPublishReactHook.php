<?php

namespace Tir\MehrPanel\Console;

use Illuminate\Console\Events\CommandFinished;
use Illuminate\Support\Facades\Artisan;

class VendorPublishReactHook
{
    public function handle(CommandFinished $event): void
    {
        if ($event->exitCode !== 0 || $event->command !== 'vendor:publish') {
            return;
        }

        $tag = $event->input->getOption('tag');

        if ($tag !== null && $tag !== '' && $tag !== 'mehr-panel') {
            return;
        }

        Artisan::call('mehr-panel:publish-react', [
            '--force' => (bool) $event->input->getOption('force'),
        ]);

        $output = trim(Artisan::output());
        if ($output !== '') {
            $event->output->writeln($output);
        }
    }
}