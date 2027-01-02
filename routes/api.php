<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CustomerController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ExpenseController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\LooseItemController;
use App\Http\Controllers\Api\V1\OnlineOrderController;
use App\Http\Controllers\Api\V1\OnlineStoreController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\PurchaseController;
use App\Http\Controllers\Api\V1\SaleController;
use App\Http\Controllers\Api\V1\ShopController;
use App\Http\Controllers\Api\V1\StockMovementController;
use App\Http\Controllers\Api\V1\StoreInventorySyncController;
use App\Http\Controllers\Api\V1\SupplierDueController;
use App\Http\Controllers\Api\V1\SyncController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Health & System
    Route::get('/health', HealthController::class)->name('api.health');

    // Public Loose-Item Catalog (no auth required so any Hamro Pasal app can fetch egg, dal, rice images & names)
    Route::get('/catalog/bundle', [LooseItemController::class, 'catalogBundle'])->name('api.catalog.bundle');
    Route::get('/catalog/units', [LooseItemController::class, 'units'])->name('api.catalog.units');
    Route::get('/categories', [CategoryController::class, 'index'])->name('api.categories.index');
    Route::get('/loose-items', [LooseItemController::class, 'index'])->name('api.loose-items.index');
    Route::get('/loose-items/{looseItem}', [LooseItemController::class, 'show'])->name('api.loose-items.show');

    // Public Online Storefront & Order Placement (WhatsApp pickup/delivery flow)
    Route::get('/store/{slug}', [OnlineStoreController::class, 'show'])->name('api.store.show');
    Route::post('/store/{slug}/orders', [OnlineOrderController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('api.store.orders.store');

    // Auth (rate limited)
    Route::get('/auth/google/config', [AuthController::class, 'googleConfig'])->name('api.auth.google.config');
    Route::middleware('throttle:15,1')->group(function () {
        Route::post('/auth/google', [AuthController::class, 'googleLogin'])->name('api.auth.google');
        Route::post('/auth/register', [AuthController::class, 'register'])->name('api.auth.register');
        Route::post('/auth/login', [AuthController::class, 'login'])->name('api.auth.login');
        Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->name('api.auth.forgot');
        Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->name('api.auth.reset');
    });

    // Authenticated Shop Owner APIs
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me'])->name('api.auth.me');
        Route::post('/auth/logout', [AuthController::class, 'logout'])->name('api.auth.logout');
        Route::post('/auth/change-password', [AuthController::class, 'changePassword'])->name('api.auth.change-password');
        Route::post('/shops', [ShopController::class, 'store'])->name('api.shops.store');
        Route::delete('/account', [ShopController::class, 'deleteAccount'])->name('api.account.delete');

        // Shop-scoped operational APIs
        Route::middleware('shop')->group(function () {
            Route::get('/shop', [ShopController::class, 'show'])->name('api.shop.show');
            Route::match(['put', 'patch', 'post'], '/shop', [ShopController::class, 'update'])->name('api.shop.update');
            Route::post('/shop/toggle-pause', [ShopController::class, 'togglePause'])->name('api.shop.toggle-pause');

            Route::get('/dashboard', [DashboardController::class, 'summary'])->name('api.dashboard');

            // Products (custom + imported from loose catalog)
            Route::get('/products/low-stock', [ProductController::class, 'lowStock'])->name('api.products.low-stock');
            Route::get('/products/barcode/{barcode}', [ProductController::class, 'byBarcode'])->name('api.products.barcode');
            Route::post('/products/import-loose', [ProductController::class, 'importFromLooseCatalog'])->name('api.products.import-loose');
            Route::get('/products', [ProductController::class, 'index'])->name('api.products.index');
            Route::post('/products', [ProductController::class, 'store'])->name('api.products.store');
            Route::get('/products/{product}', [ProductController::class, 'show'])->name('api.products.show');
            Route::match(['put', 'patch', 'post'], '/products/{product}', [ProductController::class, 'update'])->name('api.products.update');
            Route::delete('/products/{product}', [ProductController::class, 'deactivate'])->name('api.products.destroy');

            // Sales
            Route::get('/sales', [SaleController::class, 'index'])->name('api.sales.index');
            Route::post('/sales', [SaleController::class, 'store'])->name('api.sales.store');
            Route::get('/sales/{sale}', [SaleController::class, 'show'])->name('api.sales.show');
            Route::post('/sales/{sale}/cancel', [SaleController::class, 'cancel'])->name('api.sales.cancel');

            // Stock & Purchases
            Route::get('/stock-movements', [StockMovementController::class, 'index'])->name('api.stock.index');
            Route::post('/stock-movements/adjust', [StockMovementController::class, 'adjust'])->name('api.stock.adjust');
            Route::get('/purchases', [PurchaseController::class, 'index'])->name('api.purchases.index');
            Route::post('/purchases', [PurchaseController::class, 'store'])->name('api.purchases.store');

            // Udhaar Customers & Ledger
            Route::get('/customers', [CustomerController::class, 'index'])->name('api.customers.index');
            Route::post('/customers', [CustomerController::class, 'store'])->name('api.customers.store');
            Route::get('/customers/{customer}', [CustomerController::class, 'show'])->name('api.customers.show');
            Route::match(['put', 'patch'], '/customers/{customer}', [CustomerController::class, 'update'])->name('api.customers.update');
            Route::post('/customers/{customer}/payments', [CustomerController::class, 'recordPayment'])->name('api.customers.payments');
            Route::get('/customers/{customer}/whatsapp-reminder', [CustomerController::class, 'whatsappReminder'])->name('api.customers.whatsapp');

            // Expenses & Supplier Dues
            Route::get('/expenses', [ExpenseController::class, 'index'])->name('api.expenses.index');
            Route::post('/expenses', [ExpenseController::class, 'store'])->name('api.expenses.store');
            Route::delete('/expenses/{expense}', [ExpenseController::class, 'destroy'])->name('api.expenses.destroy');
            Route::get('/supplier-dues', [SupplierDueController::class, 'index'])->name('api.supplier-dues.index');
            Route::post('/supplier-dues', [SupplierDueController::class, 'store'])->name('api.supplier-dues.store');
            Route::post('/supplier-dues/{supplierDue}/pay', [SupplierDueController::class, 'pay'])->name('api.supplier-dues.pay');

            // Online Store Link, Inventory Publish & Orders management
            Route::get('/store-link', [OnlineStoreController::class, 'shareLink'])->name('api.store.share-link');
            Route::post('/store-sync/products', StoreInventorySyncController::class)->name('api.store.sync-products');
            Route::get('/orders', [OnlineOrderController::class, 'index'])->name('api.orders.index');
            Route::patch('/orders/{order}/status', [OnlineOrderController::class, 'updateStatus'])->name('api.orders.status');
            Route::post('/orders/{order}/fulfill', [OnlineOrderController::class, 'fulfill'])->name('api.orders.fulfill');

            // Offline-first Sync
            Route::post('/sync/push', [SyncController::class, 'push'])->name('api.sync.push');
            Route::get('/sync/pull', [SyncController::class, 'pull'])->name('api.sync.pull');
        });

        // Admin-only Master Loose-Item Catalog & Category CRUD APIs
        Route::middleware('admin')->prefix('admin')->group(function () {
            Route::post('/categories', [CategoryController::class, 'store'])->name('api.admin.categories.store');
            Route::match(['put', 'patch', 'post'], '/categories/{category}', [CategoryController::class, 'update'])->name('api.admin.categories.update');
            Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('api.admin.categories.destroy');

            Route::post('/loose-items', [LooseItemController::class, 'store'])->name('api.admin.loose-items.store');
            Route::match(['put', 'patch', 'post'], '/loose-items/{looseItem}', [LooseItemController::class, 'update'])->name('api.admin.loose-items.update');
            Route::post('/loose-items/{looseItem}/image', [LooseItemController::class, 'uploadImage'])->name('api.admin.loose-items.image');
            Route::delete('/loose-items/{looseItem}', [LooseItemController::class, 'destroy'])->name('api.admin.loose-items.destroy');
        });
    });
});
