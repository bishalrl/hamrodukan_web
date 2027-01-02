<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('shops', function (Blueprint $table) {
            $table->string('theme_template', 40)->default('classic-kirana')->after('logo_path');
            $table->string('accent_color', 20)->default('#0F5C4C')->after('theme_template');
            $table->string('tagline', 255)->nullable()->after('accent_color');
            $table->string('banner_path', 500)->nullable()->after('tagline');
            $table->string('opening_hours', 120)->nullable()->after('banner_path');
            $table->boolean('delivery_enabled')->default(true)->after('opening_hours');
            $table->decimal('delivery_fee', 10, 2)->default(0)->after('delivery_enabled');
            $table->decimal('min_order_amount', 10, 2)->default(0)->after('delivery_fee');
            $table->string('vat_mode', 20)->default('inclusive')->after('vat_percent');
        });
    }

    public function down(): void
    {
        Schema::table('shops', function (Blueprint $table) {
            $table->dropColumn([
                'theme_template',
                'accent_color',
                'tagline',
                'banner_path',
                'opening_hours',
                'delivery_enabled',
                'delivery_fee',
                'min_order_amount',
                'vat_mode',
            ]);
        });
    }
};
