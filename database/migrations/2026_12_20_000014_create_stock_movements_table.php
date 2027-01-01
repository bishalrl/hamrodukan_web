<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('client_id')->nullable();
            $table->decimal('delta', 12, 3);
            $table->decimal('resulting_qty', 12, 3);
            $table->string('reason', 40); // sale | purchase | damage | expiry | count_mismatch | return | cancelled_sale | initial
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'product_id', 'created_at']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
    }
};
