<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('loose_item_id')->nullable()->constrained('loose_items')->nullOnDelete();
            $table->string('client_id')->nullable(); // Optional local Drift UUID/ID for idempotent sync
            $table->string('name');
            $table->string('barcode')->nullable();
            $table->string('unit', 20)->default('pcs');
            $table->decimal('buy_price', 12, 2)->default(0);
            $table->decimal('sell_price', 12, 2)->default(0);
            $table->decimal('stock_qty', 12, 3)->default(0);
            $table->decimal('low_stock_level', 12, 3)->nullable();
            $table->string('category')->nullable();
            $table->string('image_path')->nullable();
            $table->boolean('is_loose')->default(false);
            $table->boolean('is_visible_online')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['shop_id', 'is_active']);
            $table->index(['shop_id', 'barcode']);
            $table->index(['shop_id', 'is_loose']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
