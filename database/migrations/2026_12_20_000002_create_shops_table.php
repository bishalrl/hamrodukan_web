<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shops', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('owner_name')->default('');
            $table->string('phone')->default('');
            $table->string('address')->default('');
            $table->string('logo_path')->nullable();
            $table->string('language_code', 10)->default('en');
            $table->string('currency_code', 10)->default('NPR');
            $table->string('currency_symbol', 8)->default('₹');
            $table->string('plan', 20)->default('free'); // free | pro
            $table->boolean('store_paused')->default(false);
            $table->boolean('onboarded')->default(true);
            $table->string('pan_number')->default('');
            $table->string('vat_number')->default('');
            $table->string('bill_prefix', 20)->default('INV');
            $table->unsignedInteger('next_bill_number')->default(1);
            $table->decimal('vat_percent', 5, 2)->default(0);
            $table->timestamps();

            $table->index(['user_id', 'plan']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shops');
    }
};
