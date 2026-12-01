<?php

// Fill a DEMONSTRATION site with sample content:  php bin/shared/load_showcase.php
// Adds the quiz, dosha matches, QR batches and text marked DEMO or SAMPLE.
// Adds no accounts, orders, reviews or coupons. Safe to run again.
if (PHP_SAPI !== 'cli') {
    exit(1);
}
$root = dirname(__DIR__, 2);
require_once $root . '/vendor/autoload.php';

use App\Core\Database;
use App\Core\Env;
use App\Core\Migrator;

Env::load($root);

echo "This publishes SAMPLE content that is not medical information.\n";
echo "Use it only on a demonstration site, never on a shop that sells to real customers.\n";
echo 'Type DEMO to continue: ';
if (trim((string)fgets(STDIN)) !== 'DEMO') {
    echo "Nothing was changed.\n";
    exit(1);
}

try {
    $sql = (string)file_get_contents($root . '/database/seed/showcase.sql');
    Migrator::runScript(Database::createScriptConnection(), $sql);
} catch (Throwable $e) {
    fwrite(STDERR, 'Loading failed: ' . $e->getMessage() . "\n");
    exit(1);
}
echo "Done. The quiz is published and sample content is visible.\n";
