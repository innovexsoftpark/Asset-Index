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
            // More car demos (sale only; invented sample text, placeholder prices).
            ['toyota', 'allion', 2018, 'reconditioned', 'Toyota Allion 2018, pearl white, first owner in Bangladesh', 3150000, 38000, 'octane', 'dhaka-uttara'],
            ['toyota', 'axio', 2016, 'used', 'Toyota Axio 2016 hybrid, low fuel cost', 1950000, 72000, 'hybrid', 'dhaka-mirpur'],
            ['toyota', 'corolla', 2019, 'reconditioned', 'Toyota Corolla 2019 sedan with push start', 3400000, 29000, 'octane', 'dhaka-gulshan'],
            ['toyota', 'aqua', 2017, 'used', 'Toyota Aqua 2017, compact hybrid for city driving', 1650000, 64000, 'hybrid', 'dhaka-dhanmondi'],
            ['toyota', 'fielder', 2015, 'used', 'Toyota Fielder 2015 wagon, large boot, well kept', 1750000, 91000, 'octane', 'chattogram-agrabad'],
            ['toyota', 'harrier', 2020, 'reconditioned', 'Toyota Harrier 2020 SUV, sunroof and leather seats', 7800000, 22000, 'octane', 'dhaka-banani'],
            ['toyota', 'prado', 2016, 'used', 'Toyota Land Cruiser Prado 2016, diesel, seven seats', 9500000, 85000, 'diesel', 'dhaka-gulshan'],
            ['toyota', 'hiace', 2014, 'used', 'Toyota Hiace 2014 microbus, 12 seats, good for business', 2600000, 140000, 'diesel', 'dhaka-tejgaon', 'manual'],
            ['honda', 'civic', 2019, 'reconditioned', 'Honda Civic 2019 turbo, sporty and comfortable', 3900000, 31000, 'octane', 'dhaka-bashundhara-ra'],
            ['honda', 'grace', 2017, 'used', 'Honda Grace 2017 hybrid sedan, single owner', 1850000, 58000, 'hybrid', 'dhaka-mohammadpur'],
            ['honda', 'cr-v', 2018, 'reconditioned', 'Honda CR-V 2018, family SUV with all papers up to date', 4600000, 40000, 'octane', 'chattogram-khulshi'],
            ['nissan', 'x-trail', 2017, 'used', 'Nissan X-Trail 2017 hybrid SUV, seven seats', 3300000, 67000, 'hybrid', 'dhaka-uttara'],
            ['mitsubishi', 'pajero', 2015, 'used', 'Mitsubishi Pajero 2015, strong 4x4 for long trips', 4200000, 98000, 'diesel', 'sylhet-zindabazar'],
            ['suzuki', 'wagon-r', 2020, 'used', 'Suzuki Wagon R 2020, easy to park, low running cost', 1150000, 35000, 'octane', 'dhaka-mirpur', 'manual'],
            ['suzuki', 'alto', 2021, 'used', 'Suzuki Alto 2021, ideal first car', 950000, 26000, 'octane', 'gazipur-gazipur-sadar', 'manual'],
            ['hyundai', 'tucson', 2021, 'used', 'Hyundai Tucson 2021, one owner, dealer serviced', 4800000, 30000, 'petrol', 'dhaka-gulshan'],
            ['kia', 'sportage', 2019, 'used', 'Kia Sportage 2019, panoramic roof', 4100000, 47000, 'petrol', 'dhaka-banani'],
            ['mg', 'zs', 2023, 'new', 'MG ZS 2023, brand new, warranty included', 3600000, 0, 'petrol', 'dhaka-tejgaon'],
            ['bmw', '3-series', 2017, 'used', 'BMW 3 Series 2017 (320i), full service records', 5200000, 54000, 'octane', 'dhaka-gulshan'],
            ['mercedes-benz', 'c-class', 2018, 'used', 'Mercedes-Benz C-Class 2018 (C200), black on beige', 6900000, 46000, 'octane', 'dhaka-baridhara'],
        ];
        foreach ($cars as $i => $row) {
            [$make, $model, $year, $condition, $title, $price, $km, $fuel] = $row;
            $loc = $row[8] ?? 'dhaka-banani';
            $gearbox = $row[9] ?? 'automatic';
            $m = CarMake::where('slug', $make)->firstOrFail();
            $listing = $this->listing($seller, Listing::VERTICAL_CAR, 'sale', $title, $price, $loc, 100 + $i);
            $listing->car()->updateOrCreate([], [
                'car_make_id' => $m->id, 'car_model_id' => $m->models()->where('slug', $model)->value('id'),
                'year' => $year, 'condition' => $condition, 'mileage_km' => $km, 'fuel' => $fuel, 'transmission' => $gearbox,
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
