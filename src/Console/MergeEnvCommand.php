<?php

namespace Tir\MehrPanel\Console;

use Illuminate\Console\Command;

class MergeEnvCommand extends Command
{
    protected $signature = 'mehr-panel:merge-env
        {--dry-run : List keys that would be added without writing files}';

    protected $description = 'Add missing MEHR_PANEL_* keys from react/.env.example into .env and .env.example (never overwrites existing keys).';

    public function handle(): int
    {
        $templatePath = realpath(__DIR__ . '/../react/.env.example');

        if ($templatePath === false || ! is_file($templatePath)) {
            $this->error('Package react/.env.example not found. Update tir/mehr-panel or use a path repository with a current package build.');

            return static::FAILURE;
        }

        $dryRun = (bool) $this->option('dry-run');
        $entries = $this->parseTemplateEntries((string) file_get_contents($templatePath));

        if ($entries === []) {
            $this->info('No MEHR_PANEL_* keys found in package react/.env.example.');

            return static::SUCCESS;
        }

        $targets = [
            '.env.example' => base_path('.env.example'),
            '.env' => base_path('.env'),
        ];

        $failure = false;
        $totalAdded = 0;

        foreach ($targets as $label => $targetPath) {
            if (! is_file($targetPath)) {
                if ($label === '.env.example') {
                    $this->error('.env.example not found at application root.');

                    return static::FAILURE;
                }

                $this->warn('.env not found at application root — skipped (keys were still merged into .env.example if applicable).');

                continue;
            }

            $added = $this->mergeIntoFile($targetPath, $entries, $dryRun);

            if ($added === null) {
                $failure = true;

                continue;
            }

            if ($added === []) {
                $this->info("{$label}: no new MEHR_PANEL_* keys to add.");

                continue;
            }

            $this->info($label . ':');
            foreach ($added as $key) {
                $this->line('  + ' . $key);
            }

            $totalAdded += count($added);
        }

        if ($failure) {
            return static::FAILURE;
        }

        if ($totalAdded === 0) {
            $this->info('No new MEHR_PANEL_* keys to add (existing values were left unchanged).');
        } elseif ($dryRun) {
            $this->info("Dry run: {$totalAdded} key insertion(s) across env file(s).");
        } else {
            $this->info("Added {$totalAdded} MEHR_PANEL_* key(s) (existing keys were not modified).");
        }

        return static::SUCCESS;
    }

    /**
     * @param  array<string, string>  $entries
     * @return list<string>|null  Added key names, or null on write failure
     */
    private function mergeIntoFile(string $targetPath, array $entries, bool $dryRun): ?array
    {
        $targetContent = (string) file_get_contents($targetPath);
        $existingKeys = $this->parseExistingKeys($targetContent);

        $linesToAppend = [];
        $addedKeys = [];

        foreach ($entries as $key => $line) {
            if (isset($existingKeys[$key])) {
                continue;
            }

            $linesToAppend[] = $line;
            $addedKeys[] = $key;
        }

        if ($linesToAppend === []) {
            return [];
        }

        if ($dryRun) {
            return $addedKeys;
        }

        if ($targetContent !== '' && ! preg_match('/\R\z/', $targetContent)) {
            $targetContent .= PHP_EOL;
        }

        $block = ($targetContent === '' ? '' : PHP_EOL)
            . '# Mehr Panel'
            . PHP_EOL
            . implode(PHP_EOL, $linesToAppend)
            . PHP_EOL;
        $written = file_put_contents($targetPath, $targetContent . $block, LOCK_EX);

        if ($written === false) {
            $this->error('Could not write: ' . $targetPath);

            return null;
        }

        return $addedKeys;
    }

    /**
     * @return array<string, string> key => full assignment line
     */
    private function parseTemplateEntries(string $content): array
    {
        $entries = [];

        foreach (preg_split('/\R/', $content) as $line) {
            $line = trim($line);

            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            if (! preg_match('/^([A-Za-z_][A-Za-z0-9_]*)\s*=/', $line, $matches)) {
                continue;
            }

            if (! str_starts_with($matches[1], 'MEHR_PANEL_')) {
                continue;
            }

            $entries[$matches[1]] = $line;
        }

        return $entries;
    }

    /**
     * @return array<string, true>
     */
    private function parseExistingKeys(string $content): array
    {
        $keys = [];

        foreach (preg_split('/\R/', $content) as $line) {
            $line = trim($line);

            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            if (preg_match('/^([A-Za-z_][A-Za-z0-9_]*)\s*=/', $line, $matches)) {
                $keys[$matches[1]] = true;
            }
        }

        return $keys;
    }
}