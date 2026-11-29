<?php

namespace Tir\MehrPanel\Console;

use Illuminate\Console\Command;

class MergeEnvCommand extends Command
{
    protected $signature = 'mehr-panel:merge-env
        {--dry-run : List keys that would be added without writing files}';

    protected $description = 'Add missing MEHR_PANEL_* keys from react/.env.example into .env.example only (never overwrites existing keys).';

    public function handle(): int
    {
        $templatePath = realpath(__DIR__ . '/../react/.env.example');

        if ($templatePath === false || ! is_file($templatePath)) {
            $this->error('Package react/.env.example not found. Update tir/mehr-panel or use a path repository with a current package build.');

            return static::FAILURE;
        }

        $dryRun = (bool) $this->option('dry-run');
        $targetPath = base_path('.env.example');

        if (! is_file($targetPath)) {
            $this->error('.env.example not found at application root.');

            return static::FAILURE;
        }

        $added = $this->mergeIntoFile($targetPath, $templatePath, $dryRun);

        if ($added === null) {
            return static::FAILURE;
        }

        foreach ($added as $key) {
            $this->line('  + ' . $key);
        }

        $totalAdded = count($added);

        if ($totalAdded === 0) {
            $this->info('No new MEHR_PANEL_* keys to add (existing values were left unchanged).');
        } elseif ($dryRun) {
            $this->info("Dry run: {$totalAdded} key(s) would be added.");
        } else {
            $this->info("Added {$totalAdded} MEHR_PANEL_* key(s) (existing keys were not modified).");
        }

        return static::SUCCESS;
    }

    /**
     * @return list<string>|null  Added key names, or null on write failure
     */
    private function mergeIntoFile(string $targetPath, string $templatePath, bool $dryRun): ?array
    {
        $entries = $this->parseTemplateEntries((string) file_get_contents($templatePath));

        if ($entries === []) {
            return [];
        }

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