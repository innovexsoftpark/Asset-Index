<?php

namespace Database\Seeders;

use App\Models\CarMake;
use App\Models\Listing;
use App\Models\Location;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Sample listings for local development only. Every listing here is invented
 * text written for PropertyBD; none is copied from another site.
 */
class DemoListingSeeder extends Seeder
{
    public function run(): void
    {
        $seller = User::updateOrCreate(['email' => 'demo.seller@propertybd.test'], [
            'name' => 'Demo Seller', 'password' => 'password', 'role' => User::ROLE_SELLER, 'phone' => '01700000000',
        ]);

        $properties = [
            ['dhaka-bashundhara-ra', 'sale', 'flat', 'South-facing 3 bed flat near Block C park', 14500000, 1650, 'sqft', 3, 3],
            ['dhaka-uttara', 'rent', 'flat', 'Family flat for rent in Sector 7, two minutes from the main road', 38000, 1350, 'sqft', 3, 2],
            ['dhaka-mirpur', 'sale', 'flat', 'Ready 2 bed apartment with lift and generator in Mirpur 10', 6800000, 980, 'sqft', 2, 2],
            ['narayanganj-purbachal', 'sale', 'land', '5 katha residential plot in Purbachal, sector 15', 22500000, 5, 'katha', null, null],
            ['gazipur-gazipur-sadar', 'sale', 'land', '20 decimal land beside a paved road, suitable for a factory or home', 9000000, 20, 'decimal', null, null],
            ['dhaka-dhanmondi', 'sale', 'house', 'Four-storey family house on a quiet lane in Dhanmondi', 85000000, 4, 'katha', 8, 6],
            ['chattogram-khulshi', 'rent', 'house', 'Duplex with garden in Khulshi, available from next month', 120000, 3200, 'sqft', 5, 4],
            ['sylhet-uposhohor', 'sale', 'flat', 'Brand new 3 bed flat in Uposhohor with rooftop access', 7500000, 1400, 'sqft', 3, 3],
            ['dhaka-tejgaon', 'rent', 'commercial', 'Open-plan office floor in Tejgaon industrial area', 250000, 5000, 'sqft', null, 2],
            ['dhaka-mirpur', 'sale', 'flat', 'Corner 3 bed flat in Mirpur DOHS with two balconies', 9500000, 1250, 'sqft', 3, 3],
            ['dhaka-mirpur', 'sale', 'flat', 'Compact 2 bed flat near Mirpur 1 bus stand, ready to move in', 7150000, 1100, 'sqft', 2, 2],
            ['dhaka-mohammadpur', 'sale', 'flat', 'Third-floor 3 bed flat off Ring Road, Mohammadpur', 9800000, 1350, 'sqft', 3, 2],
            // Commercial demo listings (invented sample text, prices are placeholders).
            ['dhaka-gulshan', 'rent', 'commercial', 'Furnished office suite on Gulshan Avenue with meeting room', 180000, 2400, 'sqft', null, 2],
            ['dhaka-motijheel', 'rent', 'commercial', 'Office space in Motijheel near the bank district', 95000, 1800, 'sqft', null, 2],
            ['dhaka-banani', 'sale', 'commercial', 'Ground-floor showroom on Banani Road 11', 65000000, 2200, 'sqft', null, 1],
            ['dhaka-dhanmondi', 'rent', 'commercial', 'Restaurant space with kitchen setup in Dhanmondi 27', 150000, 2600, 'sqft', null, 2],
            ['dhaka-mirpur', 'rent', 'commercial', 'Corner shop facing the main road in Mirpur 10', 45000, 450, 'sqft', null, 1],
            ['dhaka-uttara', 'sale', 'commercial', 'Office floor in Uttara Sector 3, ready for handover', 32000000, 3000, 'sqft', null, 2],
            ['dhaka-mohakhali', 'rent', 'commercial', 'Small office near Mohakhali bus terminal, good for a startup', 55000, 900, 'sqft', null, 1],
            ['gazipur-tongi', 'rent', 'commercial', 'Warehouse with truck access in Tongi industrial area', 220000, 12000, 'sqft', null, 2],
            ['narayanganj-fatullah', 'sale', 'commercial', 'Factory shed on 30 decimal land in Fatullah', 75000000, 30, 'decimal', null, 2],
            ['chattogram-agrabad', 'rent', 'commercial', 'Office floor in Agrabad commercial area, Chattogram', 120000, 2800, 'sqft', null, 2],
        ];
        foreach ($properties as $i => [$loc, $purpose, $type, $title, $price, $size, $unit, $beds, $baths]) {
            $listing = $this->listing($seller, Listing::VERTICAL_PROPERTY, $purpose, $title, $price, $loc, $i);
            $listing->property()->updateOrCreate([], ['type' => $type, 'size' => $size, 'size_unit' => $unit, 'bedrooms' => $beds, 'bathrooms' => $baths, 'handover' => 'ready']);
        }

        $cars = [
            ['toyota', 'premio', 2017, 'reconditioned', 'Toyota Premio 2017, single owner, full service history', 3250000, 42000, 'octane'],
            ['honda', 'vezel', 2018, 'used', 'Honda Vezel hybrid 2018 in pearl white', 2900000, 61000, 'hybrid'],
            ['toyota', 'noah', 2015, 'used', 'Toyota Noah 2015, eight seats, ideal for families', 2350000, 98000, 'octane'],
            ['suzuki', 'swift', 2022, 'new', 'Suzuki Swift 2022, brand new, registration ready', 2150000, 0, 'petrol'],
        ];
        foreach ($cars as $i => [$make, $model, $year, $condition, $title, $price, $km, $fuel]) {
            $m = CarMake::where('slug', $make)->firstOrFail();
            $listing = $this->listing($seller, Listing::VERTICAL_CAR, 'sale', $title, $price, 'dhaka-banani', 100 + $i);
            $listing->car()->updateOrCreate([], [
                'car_make_id' => $m->id, 'car_model_id' => $m->models()->where('slug', $model)->value('id'),
                'year' => $year, 'condition' => $condition, 'mileage_km' => $km, 'fuel' => $fuel, 'transmission' => 'automatic',
            ]);
        }
    }

    private function listing(User $seller, string $vertical, string $purpose, string $title, int $price, string $loc, int $n): Listing
    {
        return Listing::updateOrCreate(['slug' => Str::slug($title)], [
            'user_id' => $seller->id,
            'vertical' => $vertical,
            'purpose' => $purpose,
            'title' => $title,
            'description' => "Sample listing for development. {$title}. Contact the seller for a viewing.",
            'price' => $price,
            'status' => Listing::STATUS_PUBLISHED,
            'location_id' => Location::where('slug', $loc)->firstOrFail()->id,
            'published_at' => now()->subHours($n),
        ]);
    }
}
