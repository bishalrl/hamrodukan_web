<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('sale_id')->nullable()->constrained()->nullOnDelete();
            $table->string('client_id')->nullable();
            $table->string('type', 20); // credit | payment | reversal
            $table->decimal('amount', 12, 2);
            $table->timestamp('entry_date');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'customer_id', 'entry_date']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_entries');
    }
};
