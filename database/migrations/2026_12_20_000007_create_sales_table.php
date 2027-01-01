<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->string('client_id')->nullable();
            $table->timestamp('sold_at');
            $table->decimal('total', 12, 2)->default(0);
            $table->decimal('discount', 12, 2)->default(0);
            $table->decimal('profit', 12, 2)->default(0);
            $table->string('payment_type', 20)->default('cash'); // cash | online | udhaar
            $table->string('status', 20)->default('done'); // done | cancelled
            $table->text('note')->nullable();
            $table->string('bill_number')->nullable();
            // Frozen shop / tax header snapshots so reprints stay consistent
            $table->string('shop_name_snapshot')->default('');
            $table->string('shop_address_snapshot')->default('');
            $table->string('shop_phone_snapshot')->default('');
            $table->string('pan_number_snapshot')->default('');
            $table->string('vat_number_snapshot')->default('');
            $table->decimal('vat_percent_snapshot', 5, 2)->default(0);
            $table->timestamps();

            $table->index(['shop_id', 'sold_at']);
            $table->index(['shop_id', 'status', 'payment_type']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales');
    }
};
