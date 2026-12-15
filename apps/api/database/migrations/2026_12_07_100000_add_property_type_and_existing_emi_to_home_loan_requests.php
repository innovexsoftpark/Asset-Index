<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Two more answers from the home loan form: what is being bought, and loans already being repaid. */
    public function up(): void
    {
        Schema::table('home_loan_requests', function (Blueprint $table) {
            $table->string('property_type', 20)->nullable()->after('employment');
            $table->unsignedBigInteger('existing_emi')->nullable()->after('monthly_income');
        });
    }

    public function down(): void
    {
        Schema::table('home_loan_requests', function (Blueprint $table) {
            $table->dropColumn(['property_type', 'existing_emi']);
        });
    }
};
