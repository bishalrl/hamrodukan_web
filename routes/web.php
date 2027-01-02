<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\CategoryAdminController;
use App\Http\Controllers\Admin\DatabaseManagerController;
use App\Http\Controllers\Admin\LooseItemAdminController;
use App\Http\Controllers\Admin\OrderAdminController;
use App\Http\Controllers\Admin\ProductAdminController;
use App\Http\Controllers\Admin\ShopAdminController;
use App\Http\Controllers\Web\PublicStoreController;
use App\Models\Category;
use App\Models\LooseItem;
use App\Models\Shop;
use Illuminate\Support\Facades\Route;

// Public landing page
Route::get('/', function () {
    return view('welcome', [
        'looseItemsCount' => LooseItem::active()->count(),
        'categoriesCount' => Category::active()->count(),
        'demoShop' => Shop::query()->first(),
        'featuredItems' => LooseItem::active()->with('category')->where('is_featured', true)->orderBy('sort_order')->limit(12)->get(),
    ]);
})->name('home');

// Public online store page (WhatsApp pickup/delivery order flow)
Route::get('/store/{slug}', PublicStoreController::class)->name('store.show');

// Unified Real-API Owner Web App (Auth, Launch Your Pasal, Billing, Inventory, Website Templates, Udhaar)
Route::view('/app', 'owner.app')->name('owner.app');
Route::view('/login', 'owner.app', ['initialScreen' => 'login'])->name('login');
Route::view('/register', 'owner.app', ['initialScreen' => 'register'])->name('register');
Route::redirect('/owner', '/app')->name('owner.portal');
Route::redirect('/portal', '/app')->name('portal.home');

// Admin Panel Auth
Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AdminAuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AdminAuthController::class, 'login'])->name('login.submit');
    Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');

    Route::middleware(['auth', 'admin'])->group(function () {
        Route::get('/', AdminDashboardController::class)->name('dashboard');

        // Loose Items Catalog & Image Management
        Route::get('/loose-items/export', [LooseItemAdminController::class, 'exportCsv'])->name('loose-items.export');
        Route::post('/loose-items/import', [LooseItemAdminController::class, 'importCsv'])->name('loose-items.import');
        Route::post('/loose-items/{looseItem}/toggle', [LooseItemAdminController::class, 'toggle'])->name('loose-items.toggle');
        Route::resource('loose-items', LooseItemAdminController::class)->except(['show']);

        // Categories
        Route::resource('categories', CategoryAdminController::class)->only(['index', 'store', 'update', 'destroy']);

        // Shops & Operational Database Management
        Route::get('/shops', [ShopAdminController::class, 'index'])->name('shops.index');
        Route::get('/shops/{shop}', [ShopAdminController::class, 'show'])->name('shops.show');
        Route::patch('/shops/{shop}/plan', [ShopAdminController::class, 'updatePlan'])->name('shops.plan');
        Route::post('/shops/{shop}/toggle-pause', [ShopAdminController::class, 'togglePause'])->name('shops.toggle-pause');

        Route::get('/products', [ProductAdminController::class, 'index'])->name('products.index');
        Route::get('/orders', [OrderAdminController::class, 'index'])->name('orders.index');
        Route::patch('/orders/{order}/status', [OrderAdminController::class, 'updateStatus'])->name('orders.status');

        // Database Manager (table browser, CSV/JSON export, SQLite backup download)
        Route::get('/database', [DatabaseManagerController::class, 'index'])->name('database.index');
        Route::get('/database/backup', [DatabaseManagerController::class, 'downloadBackup'])->name('database.backup');
        Route::get('/database/{table}', [DatabaseManagerController::class, 'showTable'])->name('database.table');
        Route::get('/database/{table}/export', [DatabaseManagerController::class, 'exportTable'])->name('database.export');
    });
});
