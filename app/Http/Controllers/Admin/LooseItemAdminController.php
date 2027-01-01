<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreLooseItemRequest;
use App\Http\Requests\UpdateLooseItemRequest;
use App\Models\Category;
use App\Models\LooseItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LooseItemAdminController extends Controller
{
    public function index(Request $request): View
    {
        $query = LooseItem::with('category');

        if ($search = $request->query('q')) {
            $query->search($search);
        }
        if ($categoryId = $request->query('category_id')) {
            $query->where('category_id', $categoryId);
        }
        if ($request->query('status') === 'active') {
            $query->where('is_active', true);
        } elseif ($request->query('status') === 'inactive') {
            $query->where('is_active', false);
        }

        $items = $query->orderBy('sort_order')->orderBy('name')->paginate(24)->withQueryString();
        $categories = Category::orderBy('sort_order')->orderBy('name')->get();

        return view('admin.loose-items.index', compact('items', 'categories'));
    }

    public function create(): View
    {
        $categories = Category::orderBy('sort_order')->orderBy('name')->get();
        $units = config('hamropasal.units');

        return view('admin.loose-items.create', compact('categories', 'units'));
    }

    public function store(StoreLooseItemRequest $request): RedirectResponse
    {
        $data = $request->validated();
        unset($data['image']);
        $data['is_featured'] = $request->boolean('is_featured');
        $data['is_active'] = $request->boolean('is_active', true);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store('loose-items', 'public');
        }

        LooseItem::create($data);

        return redirect()->route('admin.loose-items.index')->with('success', 'Loose item added successfully.');
    }

    public function edit(LooseItem $looseItem): View
    {
        $categories = Category::orderBy('sort_order')->orderBy('name')->get();
        $units = config('hamropasal.units');

        return view('admin.loose-items.edit', compact('looseItem', 'categories', 'units'));
    }

    public function update(UpdateLooseItemRequest $request, LooseItem $looseItem): RedirectResponse
    {
        $data = $request->validated();
        $removeImage = $request->boolean('remove_image');
        unset($data['image'], $data['remove_image']);
        $data['is_featured'] = $request->boolean('is_featured');
        $data['is_active'] = $request->boolean('is_active');

        if ($removeImage && $looseItem->image_path && ! str_starts_with($looseItem->image_path, 'http')) {
            Storage::disk('public')->delete($looseItem->image_path);
            $data['image_path'] = null;
        }

        if ($request->hasFile('image')) {
            if ($looseItem->image_path && ! str_starts_with($looseItem->image_path, 'http')) {
                Storage::disk('public')->delete($looseItem->image_path);
            }
            $data['image_path'] = $request->file('image')->store('loose-items', 'public');
        }

        $looseItem->update($data);

        return redirect()->route('admin.loose-items.index')->with('success', 'Loose item updated successfully.');
    }

    public function toggle(LooseItem $looseItem): RedirectResponse
    {
        $looseItem->update(['is_active' => ! $looseItem->is_active]);

        return back()->with('success', $looseItem->is_active ? 'Item activated.' : 'Item deactivated.');
    }

    public function destroy(LooseItem $looseItem): RedirectResponse
    {
        if ($looseItem->products()->exists()) {
            $looseItem->update(['is_active' => false]);

            return back()->with('success', 'Item is in use by shops and was deactivated instead of deleted.');
        }

        if ($looseItem->image_path && ! str_starts_with($looseItem->image_path, 'http')) {
            Storage::disk('public')->delete($looseItem->image_path);
        }

        $looseItem->delete();

        return redirect()->route('admin.loose-items.index')->with('success', 'Loose item deleted.');
    }

    public function exportCsv(): StreamedResponse
    {
        $filename = 'hamropasal-loose-items-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, [
                'slug', 'category_slug', 'name', 'name_hi', 'name_ne',
                'default_unit', 'suggested_buy_price', 'suggested_sell_price',
                'search_keywords', 'image_path', 'is_featured', 'is_active',
            ]);

            LooseItem::with('category')->orderBy('sort_order')->chunk(200, function ($items) use ($handle) {
                foreach ($items as $item) {
                    fputcsv($handle, [
                        $item->slug,
                        $item->category?->slug,
                        $item->name,
                        $item->name_hi,
                        $item->name_ne,
                        $item->default_unit,
                        $item->suggested_buy_price,
                        $item->suggested_sell_price,
                        $item->search_keywords,
                        $item->image_path,
                        $item->is_featured ? 1 : 0,
                        $item->is_active ? 1 : 0,
                    ]);
                }
            });

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    public function importCsv(Request $request): RedirectResponse
    {
        $request->validate([
            'csv' => ['required', 'file', 'mimes:csv,txt', 'max:5120'],
        ]);

        $catMap = Category::pluck('id', 'slug');
        $handle = fopen($request->file('csv')->getRealPath(), 'r');
        $header = fgetcsv($handle);
        $imported = 0;

        if ($header) {
            $header = array_map(fn ($h) => strtolower(trim($h)), $header);
            while (($row = fgetcsv($handle)) !== false) {
                if (count($row) !== count($header)) {
                    continue;
                }
                $assoc = array_combine($header, $row);
                $name = trim($assoc['name'] ?? '');
                if ($name === '') {
                    continue;
                }
                $slug = trim($assoc['slug'] ?? '') ?: Str::slug($name);
                $catSlug = trim($assoc['category_slug'] ?? '');

                LooseItem::updateOrCreate(
                    ['slug' => $slug],
                    [
                        'category_id' => $catMap[$catSlug] ?? null,
                        'name' => $name,
                        'name_hi' => $assoc['name_hi'] ?? null,
                        'name_ne' => $assoc['name_ne'] ?? null,
                        'default_unit' => trim($assoc['default_unit'] ?? '') ?: 'kg',
                        'available_units' => [trim($assoc['default_unit'] ?? '') ?: 'kg'],
                        'suggested_buy_price' => (float) ($assoc['suggested_buy_price'] ?? 0),
                        'suggested_sell_price' => (float) ($assoc['suggested_sell_price'] ?? 0),
                        'search_keywords' => $assoc['search_keywords'] ?? null,
                        'image_path' => ($assoc['image_path'] ?? '') !== '' ? $assoc['image_path'] : null,
                        'is_featured' => (bool) ($assoc['is_featured'] ?? false),
                        'is_active' => ($assoc['is_active'] ?? '1') !== '0',
                    ]
                );
                $imported++;
            }
        }
        fclose($handle);

        return back()->with('success', "Imported {$imported} loose items from CSV.");
    }
}
