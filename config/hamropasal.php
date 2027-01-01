<?php

return [
    'free_product_limit' => (int) env('FREE_PRODUCT_LIMIT', 50),
    'support_email' => env('SUPPORT_EMAIL', 'support@hamropasal.app'),
    'supported_languages' => ['en', 'hi', 'ne'],
    'units' => [
        'pcs' => ['en' => 'Piece', 'hi' => 'पीस', 'ne' => 'पिस'],
        'kg' => ['en' => 'Kilogram', 'hi' => 'किलो', 'ne' => 'केजी'],
        'g' => ['en' => 'Gram', 'hi' => 'ग्राम', 'ne' => 'ग्राम'],
        'litre' => ['en' => 'Litre', 'hi' => 'लीटर', 'ne' => 'लिटर'],
        'ml' => ['en' => 'Millilitre', 'hi' => 'मिलीलीटर', 'ne' => 'मि.लि.'],
        'dozen' => ['en' => 'Dozen', 'hi' => 'दर्जन', 'ne' => 'दर्जन'],
        'tray' => ['en' => 'Tray (30 pcs)', 'hi' => 'ट्रे (30 पीस)', 'ne' => 'ट्रे (३० पिस)'],
        'packet' => ['en' => 'Packet', 'hi' => 'पैकेट', 'ne' => 'प्याकेट'],
        'bundle' => ['en' => 'Bundle', 'hi' => 'बंडल', 'ne' => 'मुठा'],
    ],
    'expense_categories' => ['rent', 'electricity', 'salary', 'transport', 'maintenance', 'other'],
    'stock_reasons' => ['sale', 'purchase', 'damage', 'expiry', 'count_mismatch', 'return', 'cancelled_sale', 'initial'],
    'admin' => [
        'name' => env('ADMIN_NAME', 'Hamro Pasal Admin'),
        'email' => env('ADMIN_EMAIL', 'admin@hamropasal.app'),
        'password' => env('ADMIN_PASSWORD', 'password123'),
    ],
    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID', ''),
        'allow_demo_login' => filter_var(env('GOOGLE_ALLOW_DEMO_LOGIN', env('APP_ENV') !== 'production'), FILTER_VALIDATE_BOOLEAN),
    ],
];
