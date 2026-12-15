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
            // More sale demos (invented sample text, prices are placeholders).
            ['dhaka-gulshan', 'sale', 'flat', 'Lake-view 4 bed apartment in Gulshan 2 with two car parks', 52000000, 2800, 'sqft', 4, 4],
            ['dhaka-banani', 'sale', 'flat', 'Furnished 3 bed flat on a quiet Banani road', 32000000, 2100, 'sqft', 3, 3],
            ['dhaka-baridhara', 'sale', 'flat', 'Spacious 4 bed apartment in Baridhara with a gym in the building', 60000000, 3100, 'sqft', 4, 5],
            ['dhaka-dhanmondi', 'sale', 'flat', '3 bed flat near Dhanmondi Lake, fifth floor with lift', 21000000, 1800, 'sqft', 3, 3],
            ['dhaka-uttara', 'sale', 'flat', 'Ready 3 bed flat in Uttara Sector 11 near the school zone', 11500000, 1450, 'sqft', 3, 3],
            ['dhaka-bashundhara-ra', 'sale', 'flat', 'Brand new 4 bed flat in Bashundhara Block D', 19500000, 2050, 'sqft', 4, 4],
            ['dhaka-aftab-nagar', 'sale', 'flat', 'Affordable 2 bed flat in Aftabnagar, ready for handover', 5200000, 950, 'sqft', 2, 2],
            ['dhaka-banasree', 'sale', 'flat', '3 bed flat in Banasree Block C close to the main road', 8200000, 1300, 'sqft', 3, 2],
            ['dhaka-badda', 'sale', 'flat', 'New 2 bed flat in Middle Badda near the link road', 5900000, 1000, 'sqft', 2, 2],
            ['dhaka-lalmatia', 'sale', 'flat', 'Well-kept 3 bed flat in Lalmatia, south facing', 15500000, 1600, 'sqft', 3, 3],
            ['dhaka-khilgaon', 'sale', 'flat', 'Family 3 bed flat in Khilgaon with a car park', 8800000, 1350, 'sqft', 3, 2],
            ['dhaka-shyamoli', 'sale', 'flat', 'Second-floor 2 bed flat in Shyamoli near Ring Road', 6500000, 1050, 'sqft', 2, 2],
            ['dhaka-uttara', 'sale', 'house', 'Three-storey house on a 3 katha plot in Uttara Sector 13', 48000000, 3, 'katha', 7, 6],
            ['dhaka-mohammadpur', 'sale', 'house', 'Old two-storey house on 4 katha land in Mohammadpur', 42000000, 4, 'katha', 5, 3],
            ['dhaka-savar', 'sale', 'land', '3 katha residential plot in Savar, close to the highway', 4500000, 3, 'katha', null, null],
            ['dhaka-keraniganj', 'sale', 'land', '10 decimal land in Keraniganj with a road in front', 3800000, 10, 'decimal', null, null],
            ['narayanganj-purbachal', 'sale', 'land', '3 katha plot in Purbachal Sector 22, corner position', 14000000, 3, 'katha', null, null],
            ['chattogram-nasirabad', 'sale', 'flat', '3 bed flat in Nasirabad with a hill view', 12000000, 1500, 'sqft', 3, 3],
            ['chattogram-halishahar', 'sale', 'flat', 'Ready 2 bed flat in Halishahar near the port road', 5500000, 1050, 'sqft', 2, 2],
            ['rajshahi-shaheb-bazar', 'sale', 'house', 'Two-storey family house near Shaheb Bazar, Rajshahi', 16500000, 3, 'katha', 5, 4],
            // More land demos (invented sample text, prices are placeholders).
            ['dhaka-bashundhara-riverview', 'sale', 'land', '5 katha residential plot in Bashundhara Riverview, south facing', 15000000, 5, 'katha', null, null],
            ['dhaka-uttara', 'sale', 'land', '3 katha plot in Uttara Sector 15 near the lake road', 21000000, 3, 'katha', null, null],
            ['dhaka-jalshiri-abashon', 'sale', 'land', '4 katha plot in Jolshiri Abashon with all utilities nearby', 26000000, 4, 'katha', null, null],
            ['dhaka-green-model-town', 'sale', 'land', '2.5 katha residential plot in Green Model Town', 6500000, 2.5, 'katha', null, null],
            ['dhaka-sunvalley-abashon', 'sale', 'land', '3 katha plot in Sunvalley Abashon, 25 feet road in front', 5400000, 3, 'katha', null, null],
            ['narayanganj-purbachal', 'sale', 'land', '10 katha plot in Purbachal Sector 4, suitable for a building', 48000000, 10, 'katha', null, null],
            ['narayanganj-rupganj', 'sale', 'land', '15 decimal land in Rupganj beside the village road', 4200000, 15, 'decimal', null, null],
            ['dhaka-savar', 'sale', 'land', '8 decimal land near Savar EPZ, good for a small factory', 5200000, 8, 'decimal', null, null],
            ['gazipur-kaliakair', 'sale', 'land', '1 bigha agricultural land in Kaliakair with a pond', 7500000, 33, 'decimal', null, null],
            ['gazipur-tongi', 'sale', 'land', '5 katha plot in Tongi close to the main road', 11000000, 5, 'katha', null, null],
            ['dhaka-keraniganj', 'sale', 'land', '6 katha plot in Keraniganj near the new bridge road', 7800000, 6, 'katha', null, null],
            ['munshiganj', 'sale', 'land', '25 decimal riverside land in Munshiganj', 3500000, 25, 'decimal', null, null],
            ['manikganj', 'sale', 'land', '12 decimal land in Manikganj town, near the highway', 3000000, 12, 'decimal', null, null],
            ['chattogram-khulshi', 'sale', 'land', '3 katha hill-view plot in Khulshi', 18000000, 3, 'katha', null, null],
            ['chattogram-patenga', 'sale', 'land', '10 decimal land near Patenga, good for a warehouse', 9500000, 10, 'decimal', null, null],
            ['coxs-bazar-inani', 'sale', 'land', '20 decimal land near Inani beach road', 12000000, 20, 'decimal', null, null],
            ['sylhet-uposhohor', 'sale', 'land', '4 katha residential plot in Sylhet Uposhohor', 9600000, 4, 'katha', null, null],
            ['rajshahi-uposhohor', 'sale', 'land', '3 katha plot in Rajshahi Uposhohor, quiet block', 4800000, 3, 'katha', null, null],
            ['khulna-sonadanga', 'sale', 'land', '5 katha plot in Sonadanga, two minutes from the bypass', 6000000, 5, 'katha', null, null],
            ['mymensingh-charpara', 'sale', 'land', '4 katha plot in Charpara, Mymensingh', 3600000, 4, 'katha', null, null],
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
            // 30 more car demos (owner asked 2026-12-08; sale only, invented sample text, placeholder prices).
            ['toyota', 'voxy', 2016, 'used', 'Toyota Voxy 2016, eight seats, sliding doors', 2550000, 88000, 'octane', 'dhaka-mohakhali'],
            ['toyota', 'c-hr', 2019, 'reconditioned', 'Toyota C-HR 2019 hybrid crossover in blue', 3700000, 33000, 'hybrid', 'dhaka-uttara'],
            ['toyota', 'prius', 2016, 'used', 'Toyota Prius 2016, very low fuel use', 2050000, 76000, 'hybrid', 'chattogram-nasirabad'],
            ['toyota', 'camry', 2018, 'reconditioned', 'Toyota Camry 2018 hybrid, executive sedan', 5600000, 36000, 'hybrid', 'dhaka-gulshan'],
            ['toyota', 'yaris', 2020, 'used', 'Toyota Yaris 2020 hatchback, neat and clean', 1900000, 28000, 'octane', 'dhaka-rampura'],
            ['toyota', 'land-cruiser', 2015, 'used', 'Toyota Land Cruiser 2015 V8, well maintained', 14500000, 110000, 'diesel', 'dhaka-baridhara'],
            ['honda', 'fit', 2017, 'used', 'Honda Fit 2017 hybrid, small car with big space', 1550000, 62000, 'hybrid', 'dhaka-khilgaon'],
            ['honda', 'insight', 2019, 'reconditioned', 'Honda Insight 2019 hybrid sedan, smart key', 3050000, 30000, 'hybrid', 'sylhet-uposhohor'],
            ['nissan', 'sunny', 2016, 'used', 'Nissan Sunny 2016, simple and reliable sedan', 1250000, 84000, 'cng', 'narayanganj-narayanganj-sadar'],
            ['nissan', 'note', 2018, 'reconditioned', 'Nissan Note e-Power 2018, quiet city car', 1800000, 41000, 'hybrid', 'dhaka-shyamoli'],
            ['nissan', 'juke', 2015, 'used', 'Nissan Juke 2015, compact crossover with character', 1650000, 79000, 'octane', 'khulna-sonadanga'],
            ['mitsubishi', 'outlander', 2018, 'used', 'Mitsubishi Outlander 2018, seven seats, 4WD', 3500000, 64000, 'petrol', 'chattogram-panchlaish'],
            ['mitsubishi', 'lancer', 2012, 'used', 'Mitsubishi Lancer 2012, CNG fitted, papers clear', 950000, 135000, 'cng', 'cumilla', 'manual'],
            ['suzuki', 'ciaz', 2021, 'used', 'Suzuki Ciaz 2021 sedan, one owner', 1750000, 33000, 'petrol', 'rajshahi-shaheb-bazar'],
            ['suzuki', 'vitara', 2022, 'new', 'Suzuki Vitara 2022, brand new compact SUV', 3300000, 0, 'petrol', 'dhaka-tejgaon'],
            ['hyundai', 'creta', 2022, 'used', 'Hyundai Creta 2022, low mileage, touch screen', 3150000, 18000, 'petrol', 'dhaka-dhanmondi'],
            ['hyundai', 'elantra', 2018, 'used', 'Hyundai Elantra 2018, comfortable family sedan', 2200000, 58000, 'petrol', 'barishal-nathullabad'],
            ['hyundai', 'santa-fe', 2019, 'used', 'Hyundai Santa Fe 2019, diesel, seven seats', 5200000, 52000, 'diesel', 'dhaka-banani'],
            ['kia', 'seltos', 2023, 'new', 'Kia Seltos 2023, brand new, registration ready', 3900000, 0, 'petrol', 'dhaka-bashundhara-ra'],
            ['kia', 'picanto', 2019, 'used', 'Kia Picanto 2019, easy city hatchback', 1150000, 39000, 'petrol', 'mymensingh-charpara', 'manual'],
            ['mazda', 'axela', 2016, 'reconditioned', 'Mazda Axela 2016 hatchback, sporty drive', 1850000, 47000, 'octane', 'dhaka-mirpur'],
            ['mazda', 'cx-5', 2018, 'used', 'Mazda CX-5 2018, red, leather interior', 3650000, 55000, 'petrol', 'chattogram-khulshi'],
            ['proton', 'saga', 2022, 'new', 'Proton Saga 2022, brand new budget sedan', 1650000, 0, 'petrol', 'dhaka-tejgaon', 'manual'],
            ['proton', 'x70', 2021, 'used', 'Proton X70 2021 SUV, panoramic roof', 3400000, 27000, 'petrol', 'gazipur-tongi'],
            ['bmw', 'x1', 2019, 'used', 'BMW X1 2019 (sDrive18i), dealer serviced', 5900000, 38000, 'octane', 'dhaka-gulshan'],
            ['bmw', '5-series', 2017, 'used', 'BMW 5 Series 2017 (530e) plug-in hybrid', 7400000, 49000, 'hybrid', 'dhaka-baridhara'],
            ['mercedes-benz', 'e-class', 2019, 'used', 'Mercedes-Benz E-Class 2019 (E200), white', 9800000, 41000, 'octane', 'dhaka-gulshan'],
            ['audi', 'a4', 2018, 'used', 'Audi A4 2018, quattro, full papers', 5300000, 51000, 'octane', 'dhaka-banani'],
            ['audi', 'q5', 2019, 'used', 'Audi Q5 2019 SUV, virtual cockpit', 7900000, 44000, 'petrol', 'chattogram-agrabad'],
            ['tata', 'nexon', 2023, 'new', 'Tata Nexon 2023, brand new compact SUV', 2600000, 0, 'petrol', 'rangpur-dhap', 'manual'],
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
