<?php

namespace Tir\MehrPanel\Console;

class PackageJsonManifest
{
    public static function reactPackagePath(): string
    {
        return __DIR__ . '/../react/package.json';
    }

    /**
     * @return array<string, string>
     */
    private static function laravelRootDevDependencies(): array
    {
        $path = __DIR__ . '/../react/scripts/laravel-root-dev-deps.json';

        if (! is_file($path)) {
            return [
                'concurrently' => '^9.0.1',
                'laravel-vite-plugin' => '^2.0.0',
            ];
        }

        $decoded = json_decode((string) file_get_contents($path), true);

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @return array<string, mixed>|null
     */
    public static function buildFromReact(): ?array
    {
        $reactPath = self::reactPackagePath();

        if (! is_file($reactPath)) {
            return null;
        }

        $react = json_decode((string) file_get_contents($reactPath), true);

        if (json_last_error() !== JSON_ERROR_NONE || ! is_array($react)) {
            return null;
        }

        $manifest = $react;
        $manifest['devDependencies'] = array_merge(
            $manifest['devDependencies'] ?? [],
            self::laravelRootDevDependencies()
        );

        foreach (['dependencies', 'devDependencies'] as $section) {
            if (isset($manifest[$section]) && is_array($manifest[$section])) {
                ksort($manifest[$section]);
            }
        }

        if (isset($manifest['scripts']) && is_array($manifest['scripts'])) {
            unset($manifest['scripts']['sync:root'], $manifest['scripts']['postinstall']);
        }

        return $manifest;
    }

    public static function encode(array $manifest): string
    {
        return json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . PHP_EOL;
    }

    public static function panelVersion(): ?string
    {
        $manifest = self::buildFromReact();

        if ($manifest === null) {
            return null;
        }

        $version = $manifest['version'] ?? null;

        return is_string($version) && $version !== '' ? $version : null;
    }

    public static function syncAdminConfigPanelVersion(string $version): bool
    {
        $configPath = base_path('resources/admin/src/constants/config.js');

        if (! is_file($configPath)) {
            return false;
        }

        $content = (string) file_get_contents($configPath);
        $pattern = '/(\bpanelVersion:\s*)["\'][^"\']*["\']/';
        $replacement = '$1"' . addcslashes($version, '"\\') . '"';
        $updated = preg_replace($pattern, $replacement, $content, 1, $count);

        if ($updated === null || $count === 0) {
            return false;
        }

        if ($updated === $content) {
            return true;
        }

        return file_put_contents($configPath, $updated, LOCK_EX) !== false;
    }
}