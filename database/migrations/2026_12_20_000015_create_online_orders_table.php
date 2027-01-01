<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('online_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('sale_id')->nullable()->constrained()->nullOnDelete();
            $table->string('order_number')->nullable();
            $table->string('customer_name');
            $table->string('phone')->default('');
            $table->string('address')->nullable();
            $table->string('mode', 20)->default('pickup'); // pickup | delivery
            $table->decimal('total', 12, 2)->default(0);
            $table->string('status', 20)->default('new'); // new | accepted | ready | delivered | cancelled
            $table->json('items_json');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'status']);
            $table->index('order_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('online_orders');
    }
};
