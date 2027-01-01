<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreLooseItemRequest;
use App\Http\Requests\UpdateLooseItemRequest;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\LooseItemResource;
use App\Models\Category;
use App\Models\LooseItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

class LooseItemController extends Controller
{
    /**
     * Public catalog endpoint for Flutter app: fast search, category filter,
     * language localization (en/hi/ne), featured toggle, and delta sync (updated_since).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = LooseItem::query()->with('category');

        if (! $request->boolean('include_inactive') || ! $request->user()?->isAdmin()) {
            $query->active();
        }

        if ($search = $request->query('q') ?? $request->query('search')) {
            $query->search($search);
        }

        if ($category = $request->query('category')) {
            $query->whereHas('category', function ($q) use ($category) {
                if (is_numeric($category)) {
                    $q->where('id', (int) $category);
                } else {
                    $q->where('slug', $category);
                }
            });
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        if ($updatedSince = $request->query('updated_since')) {
            $query->where('updated_at', '>=', Carbon::parse($updatedSince));
        }

        $query->orderBy('sort_order')->orderBy('name');

        if ($request->boolean('all')) {
            return LooseItemResource::collection($query->get());
        }

        $perPage = min(max((int) $request->query('per_page', 50), 1), 200);

        return LooseItemResource::collection($query->paginate($perPage));
    }

    /**
     * Full lightweight manifest for offline caching on the mobile app.
     */
    public function catalogBundle(Request $request): JsonResponse
    {
        $categories = Category::active()
            ->withCount(['looseItems' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $items = LooseItem::active()
            ->with('category')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $lastUpdated = $items->max('updated_at') ?? now();

        return response()->json([
            'version' => Carbon::parse($lastUpdated)->timestamp,
            'updated_at' => Carbon::parse($lastUpdated)->toIso8601String(),
            'lang' => (string) $request->query('lang', 'en'),
            'units' => config('hamropasal.units'),
            'categories' => CategoryResource::collection($categories),
            'items' => LooseItemResource::collection($items),
        ]);
    }

    public function show(LooseItem $looseItem): LooseItemResource
    {
        return new LooseItemResource($looseItem->load('category'));
    }

    public function store(StoreLooseItemRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['image']);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store('loose-items', 'public');
        }

        $item = LooseItem::create($data);

        return (new LooseItemResource($item->load('category')))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateLooseItemRequest $request, LooseItem $looseItem): LooseItemResource
    {
        $data = $request->validated();
        $removeImage = (bool) ($data['remove_image'] ?? false);
        unset($data['image'], $data['remove_image']);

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

        return new LooseItemResource($looseItem->load('category'));
    }

    public function uploadImage(Request $request, LooseItem $looseItem): LooseItemResource
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        if ($looseItem->image_path && ! str_starts_with($looseItem->image_path, 'http')) {
            Storage::disk('public')->delete($looseItem->image_path);
        }

        $path = $request->file('image')->store('loose-items', 'public');
        $looseItem->update(['image_path' => $path]);

        return new LooseItemResource($looseItem->load('category'));
    }

    public function destroy(LooseItem $looseItem): JsonResponse
    {
        if ($looseItem->products()->exists()) {
            $looseItem->update(['is_active' => false]);

            return response()->json([
                'message' => 'Item is linked to shop products and was deactivated instead of deleted.',
                'deactivated' => true,
            ]);
        }

        if ($looseItem->image_path && ! str_starts_with($looseItem->image_path, 'http')) {
            Storage::disk('public')->delete($looseItem->image_path);
        }

        $looseItem->delete();

        return response()->json(['message' => 'Loose item deleted.']);
    }

    public function units(): JsonResponse
    {
        return response()->json(['data' => config('hamropasal.units')]);
    }
}
