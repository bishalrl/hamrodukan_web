<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->string('client_id')->nullable();
            $table->string('category', 50); // rent | electricity | salary | transport | maintenance | other
            $table->decimal('amount', 12, 2);
            $table->timestamp('expense_date');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'expense_date']);
            $table->unique(['shop_id', 'client_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
    }
};
