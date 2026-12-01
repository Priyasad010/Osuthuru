<?php

// Put the PayHere keys into .env without editing the file by hand:  php bin/shared/setup_payhere.php
// The secret is not shown while typing and is never printed.
if (PHP_SAPI !== 'cli') {
    exit(1);
}
$target = $argv[1] ?? dirname(__DIR__, 2) . '/.env';
if (!is_file($target)) {
    fwrite(STDERR, ".env was not found.\n");
    exit(1);
}

$ask = function (string $question, callable $valid, string $default = '', bool $hidden = false): string {
    $terminal = $hidden && function_exists('stream_isatty') && stream_isatty(STDIN);
    while (true) {
        echo $question . ($default !== '' ? " [{$default}]" : '') . ': ';
        if ($terminal) {
            shell_exec('stty -echo');
        }
        $line = fgets(STDIN);
        if ($terminal) {
            shell_exec('stty echo');
            echo PHP_EOL;
        }
        if ($line === false) {
            fwrite(STDERR, "\nStopped; nothing was changed.\n");
            exit(1);
        }
        $value = trim($line) !== '' ? trim($line) : $default;
        if ($valid($value)) {
            return $value;
        }
        echo "That is not valid, please try again.\n";
    }
};
$matches = fn(string $pattern) => fn(string $v): bool => preg_match($pattern, $v) === 1;

$values = [
    'PAYHERE_MERCHANT_ID' => $ask('PayHere Merchant ID (digits)', $matches('/^\d{5,12}$/')),
    'PAYHERE_SECRET' => $ask('Merchant Secret made for this website\'s domain', $matches('/^[A-Za-z0-9+\/=]{8,128}$/'), '', true),
    'PAYHERE_SANDBOX' => $ask('Test payments only? true = sandbox, false = real money', $matches('/^(true|false)$/'), 'true'),
    // Empty: PayHere uses the website address (APP_URL)
    'PAYHERE_NOTIFY_URL' => $ask('Different notify address (press Enter for none)', $matches('#^$|^https://\S+/payments/payhere/notify$#')),
];

$text = (string)file_get_contents($target);
$newline = str_contains($text, "\r\n") ? "\r\n" : "\n";
foreach ($values as $name => $value) {
    $line = "{$name}={$value}";
    $text = preg_replace_callback("/^{$name}=[^\r\n]*/m", fn() => $line, $text, -1, $count);
    if ($count === 0) {
        $text = rtrim($text) . $newline . $line . $newline;
    }
}
file_put_contents($target, $text);

echo PHP_EOL . "Saved in .env. Now run: php bin/shared/check_site.php\n";
