<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('loose_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name'); // English display name (e.g. "Toor Dal")
            $table->string('name_hi')->nullable(); // Hindi (e.g. "तूर दाल")
            $table->string('name_ne')->nullable(); // Nepali (e.g. "रहर दाल")
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('default_unit', 20)->default('kg'); // kg | g | litre | ml | pcs | dozen | tray | packet | bundle
            $table->json('available_units')->nullable(); // e.g. ["kg", "g"]
            $table->decimal('suggested_buy_price', 12, 2)->default(0);
            $table->decimal('suggested_sell_price', 12, 2)->default(0);
            $table->string('image_path')->nullable(); // Relative path on public disk or full URL
            $table->string('search_keywords')->nullable(); // Comma-separated aliases (anda, egg, phul, dal, dhal...)
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['is_active', 'sort_order']);
            $table->index(['category_id', 'is_active']);
            $table->index('name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('loose_items');
    }
};
