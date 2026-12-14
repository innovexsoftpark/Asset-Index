<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Reference data, safe to run in every environment.
        $this->call([LocationSeeder::class, CarCatalogSeeder::class, AmenitySeeder::class, RolesAndPermissionsSeeder::class, SmsSeeder::class]);

        // Invented sample listings, local development only.
        if (app()->environment('local')) {
            $this->call(DemoListingSeeder::class);
        }
    }
}
