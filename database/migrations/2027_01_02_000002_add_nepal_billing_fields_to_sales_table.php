<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->string('buyer_name', 150)->nullable()->after('customer_id');
            $table->string('buyer_address', 255)->nullable()->after('buyer_name');
            $table->string('buyer_pan', 30)->nullable()->after('buyer_address');
            $table->string('bs_date', 30)->nullable()->after('sold_at');
            $table->string('fiscal_year', 20)->nullable()->after('bs_date');
            $table->decimal('subtotal', 12, 2)->default(0)->after('fiscal_year');
            $table->decimal('taxable_amount', 12, 2)->default(0)->after('discount');
            $table->decimal('vat_amount', 12, 2)->default(0)->after('taxable_amount');
            $table->string('vat_mode_snapshot', 20)->default('inclusive')->after('vat_percent_snapshot');
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->dropColumn([
                'buyer_name',
                'buyer_address',
                'buyer_pan',
                'bs_date',
                'fiscal_year',
                'subtotal',
                'taxable_amount',
                'vat_amount',
                'vat_mode_snapshot',
            ]);
        });
    }
};
