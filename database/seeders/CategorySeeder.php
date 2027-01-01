<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'slug' => 'eggs-dairy',
                'name' => 'Eggs & Dairy',
                'name_hi' => 'अंडे और डेयरी',
                'name_ne' => 'अण्डा र डेरी',
                'icon' => 'egg',
                'color_hex' => '#0F5C4C',
                'image_path' => 'categories/eggs-dairy.png',
                'sort_order' => 1,
            ],
            [
                'slug' => 'dal-pulses',
                'name' => 'Dal & Pulses',
                'name_hi' => 'दाल और दलहन',
                'name_ne' => 'दाल र गेडागुडी',
                'icon' => 'grain',
                'color_hex' => '#C77D2A',
                'image_path' => 'categories/dal-pulses.png',
                'sort_order' => 2,
            ],
            [
                'slug' => 'rice-grains',
                'name' => 'Rice & Grains',
                'name_hi' => 'चावल और अनाज',
                'name_ne' => 'चामल र अन्न',
                'icon' => 'rice',
                'color_hex' => '#1B7B68',
                'image_path' => 'categories/rice-grains.png',
                'sort_order' => 3,
            ],
            [
                'slug' => 'flour-atta',
                'name' => 'Flour & Atta',
                'name_hi' => 'आटा और मैदा',
                'name_ne' => 'पीठो र मैदा',
                'icon' => 'flour',
                'color_hex' => '#A8763E',
                'image_path' => 'categories/flour-atta.png',
                'sort_order' => 4,
            ],
            [
                'slug' => 'sugar-salt',
                'name' => 'Sugar & Salt',
                'name_hi' => 'चीनी और नमक',
                'name_ne' => 'चिनी र नुन',
                'icon' => 'salt',
                'color_hex' => '#2E7DA3',
                'image_path' => 'categories/sugar-salt.png',
                'sort_order' => 5,
            ],
            [
                'slug' => 'oils-ghee',
                'name' => 'Oils & Ghee',
                'name_hi' => 'तेल और घी',
                'name_ne' => 'तेल र घिउ',
                'icon' => 'oil',
                'color_hex' => '#D4941A',
                'image_path' => 'categories/oils-ghee.png',
                'sort_order' => 6,
            ],
            [
                'slug' => 'spices-masala',
                'name' => 'Spices & Masala',
                'name_hi' => 'मसाले',
                'name_ne' => 'मसला',
                'icon' => 'spice',
                'color_hex' => '#C93A2B',
                'image_path' => 'categories/spices-masala.png',
                'sort_order' => 7,
            ],
            [
                'slug' => 'tea-dryfruits',
                'name' => 'Tea & Dry Fruits',
                'name_hi' => 'चाय और मेवे',
                'name_ne' => 'चिया र बदाम',
                'icon' => 'tea',
                'color_hex' => '#5C4030',
                'image_path' => 'categories/tea-dryfruits.png',
                'sort_order' => 8,
            ],
            [
                'slug' => 'vegetables',
                'name' => 'Daily Vegetables',
                'name_hi' => 'सब्जियां',
                'name_ne' => 'तरकारी',
                'icon' => 'veg',
                'color_hex' => '#2D7D46',
                'image_path' => 'categories/vegetables.png',
                'sort_order' => 9,
            ],
        ];

        foreach ($categories as $data) {
            Category::updateOrCreate(
                ['slug' => $data['slug']],
                array_merge($data, ['is_active' => true])
            );
        }
    }
}
