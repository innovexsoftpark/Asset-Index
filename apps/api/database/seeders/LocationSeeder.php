<?php

namespace Database\Seeders;

use App\Models\Location;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Bangladesh divisions, the main districts, and popular areas in the largest cities. */
class LocationSeeder extends Seeder
{
    // division => [district => [areas]]
    private const TREE = [
        'Dhaka' => [
            'Dhaka' => ['Gulshan', 'Banani', 'Baridhara', 'Dhanmondi', 'Mohammadpur', 'Mirpur', 'Uttara', 'Bashundhara R/A', 'Badda', 'Rampura', 'Motijheel', 'Tejgaon', 'Khilgaon', 'Lalmatia', 'Malibagh', 'Mohakhali', 'Banasree', 'Aftab Nagar', 'Shyamoli', 'Keraniganj', 'Savar', 'Jalshiri Abashon', 'Sunvalley Abashon', 'Green Model Town', 'Bashundhara Riverview'],
            'Gazipur' => ['Tongi', 'Gazipur Sadar', 'Kaliakair'],
            'Narayanganj' => ['Narayanganj Sadar', 'Fatullah', 'Rupganj', 'Purbachal'],
            'Narsingdi' => [], 'Tangail' => [], 'Faridpur' => [], 'Manikganj' => [], 'Munshiganj' => [],
        ],
        'Chattogram' => [
            'Chattogram' => ['Agrabad', 'Khulshi', 'Nasirabad', 'Panchlaish', 'Halishahar', 'GEC Circle', 'Chawkbazar', 'Patenga'],
            "Cox's Bazar" => ['Kolatoli', 'Inani'],
            'Cumilla' => [], 'Feni' => [], 'Noakhali' => [], 'Brahmanbaria' => [], 'Chandpur' => [],
        ],
        'Sylhet' => [
            'Sylhet' => ['Zindabazar', 'Uposhohor', 'Ambarkhana', 'Shibganj'],
            'Moulvibazar' => [], 'Habiganj' => [], 'Sunamganj' => [],
        ],
        'Rajshahi' => ['Rajshahi' => ['Shaheb Bazar', 'Uposhohor'], 'Bogura' => [], 'Pabna' => [], 'Naogaon' => [], 'Sirajganj' => []],
        'Khulna' => ['Khulna' => ['Sonadanga', 'Khalishpur', 'Boyra'], 'Jashore' => [], 'Kushtia' => [], 'Satkhira' => [], 'Bagerhat' => []],
        'Barishal' => ['Barishal' => ['Nathullabad', 'Sadar Road'], 'Patuakhali' => [], 'Bhola' => [], 'Pirojpur' => []],
        'Rangpur' => ['Rangpur' => ['Jahaj Company More', 'Dhap'], 'Dinajpur' => [], 'Kurigram' => [], 'Gaibandha' => []],
        'Mymensingh' => ['Mymensingh' => ['Ganginar Par', 'Charpara'], 'Jamalpur' => [], 'Netrokona' => [], 'Sherpur' => []],
    ];

    public function run(): void
    {
        foreach (self::TREE as $division => $districts) {
            $d = $this->upsert(null, 'division', $division, Str::slug($division).'-division');
            foreach ($districts as $district => $areas) {
                $dist = $this->upsert($d->id, 'district', $district, Str::slug($district));
                foreach ($areas as $area) {
                    $this->upsert($dist->id, 'area', $area, Str::slug($district.' '.$area));
                }
            }
        }
    }

    private function upsert(?int $parentId, string $type, string $name, string $slug): Location
    {
        return Location::updateOrCreate(['slug' => $slug], ['parent_id' => $parentId, 'type' => $type, 'name' => $name]);
    }
}
