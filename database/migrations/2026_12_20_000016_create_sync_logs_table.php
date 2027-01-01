<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sync_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->string('operation_type', 60);
            $table->string('client_id')->nullable();
            $table->json('payload');
            $table->string('status', 20)->default('applied'); // applied | failed | duplicate
            $table->text('error_message')->nullable();
            $table->timestamp('client_created_at')->nullable();
            $table->timestamps();

            $table->index(['shop_id', 'operation_type', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sync_logs');
    }
};
