<?php

namespace Tir\MehrPanel\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use SplFileInfo;
use Symfony\Component\Finder\Finder;

class PublishReactAssetsCommand extends Command
{
    protected $signature = 'mehr-panel:publish-react
        {--force : Overwrite existing files}';

    protected $description = 'Publish React admin sources to resources/admin (excludes .env and .env.example).';

    public function handle(): int
    {
        $source = realpath(__DIR__ . '/../react');

        if ($source === false || ! is_dir($source)) {
            $this->error('Package React sources could not be found.');

            return static::FAILURE;
        }

        $destination = base_path('resources/admin');
        $force = (bool) $this->option('force');

        $finder = (new Finder())
            ->files()
            ->in($source)
            ->ignoreDotFiles(false);

        $published = 0;
        $skipped = 0;

        foreach ($finder as $file) {
            /** @var SplFileInfo $file */
            $relative = str_replace('\\', '/', $file->getRelativePathname());

            if ($this->shouldSkip($relative)) {
                $skipped++;
                continue;
            }

            $target = $destination . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative);

            if (File::exists($target) && ! $force) {
                $skipped++;
                continue;
            }

            File::ensureDirectoryExists(dirname($target));
            File::copy($file->getPathname(), $target);
            $published++;
        }

        $this->removeStrayEnvFiles($destination);

        $this->info("Published {$published} file(s) to resources/admin (skipped {$skipped}).");

        return static::SUCCESS;
    }

    private function shouldSkip(string $relativePath): bool
    {
        $base = basename($relativePath);

        if ($base === '.env' || $base === '.env.example') {
            return true;
        }

        if (str_starts_with($base, '.env.')) {
            return true;
        }

        if ($relativePath === 'node_modules' || str_starts_with($relativePath, 'node_modules/')) {
            return true;
        }

        if ($relativePath === 'dist' || str_starts_with($relativePath, 'dist/')) {
            return true;
        }

        return false;
    }

    private function removeStrayEnvFiles(string $adminRoot): void
    {
        if (! is_dir($adminRoot)) {
            return;
        }

        foreach (['.env', '.env.example'] as $name) {
            $path = $adminRoot . DIRECTORY_SEPARATOR . $name;
            if (is_file($path)) {
                @unlink($path);
            }
        }

        foreach (glob($adminRoot . DIRECTORY_SEPARATOR . '.env.*') ?: [] as $path) {
            if (is_file($path)) {
                @unlink($path);
            }
        }
    }
}