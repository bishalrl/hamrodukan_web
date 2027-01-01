<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supplier_dues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->string('client_id')->nullable();
            $table->string('supplier');
            $table->decimal('amount_owed', 12, 2)->default(0);
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'supplier']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supplier_dues');
    }
};
