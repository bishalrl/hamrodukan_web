<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->string('client_id')->nullable();
            $table->string('name');
            $table->string('phone')->default('');
            $table->decimal('balance', 12, 2)->default(0);
            $table->decimal('credit_limit', 12, 2)->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'balance']);
            $table->index(['shop_id', 'phone']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
