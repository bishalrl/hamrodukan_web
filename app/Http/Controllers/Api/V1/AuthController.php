<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ShopResource;
use App\Models\Shop;
use App\Models\User;
use App\Services\Auth\GoogleTokenVerifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class AuthController extends Controller
{
    public function googleConfig(): JsonResponse
    {
        $clientId = trim((string) config('hamropasal.google.client_id', ''));

        return response()->json([
            'client_id' => $clientId,
            'enabled' => $clientId !== '',
            'demo_enabled' => (bool) config('hamropasal.google.allow_demo_login', false),
        ]);
    }

    public function googleLogin(Request $request, GoogleTokenVerifier $verifier): JsonResponse
    {
        $validated = $request->validate([
            'id_token' => ['nullable', 'string'],
            'demo' => ['nullable', 'boolean'],
            'email' => ['nullable', 'email', 'max:150'],
            'name' => ['nullable', 'string', 'max:120'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'shop_name' => ['nullable', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'language_code' => ['nullable', 'string', 'in:en,hi,ne'],
            'currency_code' => ['nullable', 'string', 'max:10'],
            'currency_symbol' => ['nullable', 'string', 'max:8'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        if (! empty($validated['demo'])) {
            if (! config('hamropasal.google.allow_demo_login', false)) {
                return response()->json(['message' => 'Demo Google sign-in is disabled in this environment.'], 403);
            }
            $email = strtolower(trim((string) ($validated['email'] ?? '')));
            if ($email === '') {
                throw ValidationException::withMessages(['email' => ['Email is required for local demo Google sign-in.']]);
            }
            $googleProfile = [
                'google_id' => 'demo-'.sha1($email),
                'email' => $email,
                'name' => trim((string) ($validated['name'] ?? strstr($email, '@', true) ?: 'Pasal Owner')),
                'avatar_url' => $validated['avatar_url'] ?? null,
            ];
        } else {
            if (empty($validated['id_token'])) {
                throw ValidationException::withMessages(['id_token' => ['Google ID token is required.']]);
            }
            try {
                $googleProfile = $verifier->verify($validated['id_token']);
            } catch (RuntimeException $e) {
                return response()->json(['message' => $e->getMessage()], 422);
            }
        }

        [$user, $shop, $token, $isNewUser] = DB::transaction(function () use ($googleProfile, $validated) {
            $user = User::query()
                ->where('google_id', $googleProfile['google_id'])
                ->orWhere('email', $googleProfile['email'])
                ->first();

            $isNewUser = false;

            if (! $user) {
                $isNewUser = true;
                $user = User::create([
                    'name' => $googleProfile['name'],
                    'email' => $googleProfile['email'],
                    'phone' => ! empty($validated['phone']) ? trim($validated['phone']) : null,
                    'google_id' => $googleProfile['google_id'],
                    'avatar_url' => $googleProfile['avatar_url'],
                    'auth_provider' => 'google',
                    'email_verified_at' => now(),
                    'password' => Hash::make(Str::random(32)),
                    'role' => 'owner',
                    'is_active' => true,
                ]);
            } else {
                $updates = [];
                if (! $user->google_id) {
                    $updates['google_id'] = $googleProfile['google_id'];
                }
                if ($googleProfile['avatar_url'] && $user->avatar_url !== $googleProfile['avatar_url']) {
                    $updates['avatar_url'] = $googleProfile['avatar_url'];
                }
                if (! $user->email_verified_at) {
                    $updates['email_verified_at'] = now();
                }
                if (! empty($updates)) {
                    $user->update($updates);
                }
            }

            if (! $user->is_active) {
                return [$user, null, null, false];
            }

            $shop = $user->primaryShop;
            if (! $shop && ! empty($validated['shop_name'])) {
                $shop = Shop::create([
                    'user_id' => $user->id,
                    'name' => trim($validated['shop_name']),
                    'owner_name' => $user->name,
                    'phone' => trim((string) ($validated['phone'] ?? $user->phone ?? '')),
                    'address' => trim((string) ($validated['address'] ?? '')),
                    'language_code' => $validated['language_code'] ?? 'en',
                    'currency_code' => $validated['currency_code'] ?? 'NPR',
                    'currency_symbol' => $validated['currency_symbol'] ?? '₹',
                    'plan' => 'free',
                    'onboarded' => true,
                ]);
            }

            $token = $user->createToken($validated['device_name'] ?? 'hamropasal-web')->plainTextToken;

            return [$user->fresh(), $shop, $token, $isNewUser];
        });

        if (! $user->is_active) {
            return response()->json(['message' => 'This account is deactivated.'], 403);
        }

        $shops = $user->shops()->get();

        return response()->json([
            'token' => $token,
            'is_new_user' => $isNewUser,
            'needs_shop_setup' => $shops->isEmpty(),
            'user' => $this->serializeUser($user),
            'shop' => $shop ? new ShopResource($shop) : null,
            'shops' => ShopResource::collection($shops),
        ], $isNewUser ? 201 : 200);
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'min:7', 'max:30', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
            'shop_name' => ['nullable', 'string', 'min:2', 'max:150'],
            'address' => ['nullable', 'string', 'max:255'],
            'language_code' => ['nullable', 'string', 'in:en,hi,ne'],
            'currency_code' => ['nullable', 'string', 'max:10'],
            'currency_symbol' => ['nullable', 'string', 'max:8'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        [$user, $shop, $token] = DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'phone' => ! empty($validated['phone']) ? trim($validated['phone']) : null,
                'password' => Hash::make($validated['password']),
                'auth_provider' => 'email',
                'role' => 'owner',
                'is_active' => true,
            ]);

            $shop = null;
            if (! empty($validated['shop_name'])) {
                $shop = Shop::create([
                    'user_id' => $user->id,
                    'name' => trim($validated['shop_name']),
                    'owner_name' => trim($validated['name']),
                    'phone' => trim((string) ($validated['phone'] ?? '')),
                    'address' => trim((string) ($validated['address'] ?? '')),
                    'language_code' => $validated['language_code'] ?? 'en',
                    'currency_code' => $validated['currency_code'] ?? 'NPR',
                    'currency_symbol' => $validated['currency_symbol'] ?? 'Rs.',
                    'opening_hours' => '7:00 AM – 9:00 PM Daily',
                    'theme_template' => 'classic-kirana',
                    'accent_color' => '#0F5C4C',
                    'plan' => 'free',
                    'onboarded' => true,
                ]);
            }

            $token = $user->createToken($validated['device_name'] ?? 'hamrodukan-web')->plainTextToken;

            return [$user, $shop, $token];
        });

        $shops = $user->shops()->get();

        return response()->json([
            'token' => $token,
            'needs_shop_setup' => $shops->isEmpty(),
            'user' => $this->serializeUser($user),
            'shop' => $shop ? new ShopResource($shop) : null,
            'shops' => ShopResource::collection($shops),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $login = strtolower(trim($validated['email']));
        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$login])
            ->orWhere('phone', trim($validated['email']))
            ->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided email/phone or password is incorrect.'],
            ]);
        }

        if (! $user->is_active) {
            return response()->json(['message' => 'This account is deactivated.'], 403);
        }

        $token = $user->createToken($validated['device_name'] ?? 'hamrodukan-web')->plainTextToken;
        $shops = $user->shops()->get();
        $shop = $shops->first();

        return response()->json([
            'token' => $token,
            'needs_shop_setup' => $shops->isEmpty(),
            'user' => $this->serializeUser($user),
            'shop' => $shop ? new ShopResource($shop) : null,
            'shops' => ShopResource::collection($shops),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'max:100', 'confirmed'],
        ]);

        $user = $request->user();
        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Your current password is incorrect.'],
            ]);
        }

        $user->update(['password' => Hash::make($validated['password'])]);

        return response()->json(['message' => 'Password updated successfully.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();

        $resetCode = null;
        if ($user) {
            $resetCode = (string) random_int(100000, 999999);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                ['token' => Hash::make($resetCode), 'created_at' => now()]
            );
            logger()->info("HamroDukan password reset code for {$user->email}: {$resetCode}");
        }

        return response()->json([
            'message' => 'If an account matches that email, a 6-digit reset code has been generated.',
            // Returned only in non-production environments to ease testing before SMTP is configured
            'dev_reset_code' => app()->isProduction() ? null : $resetCode,
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', 'min:6', 'max:100', 'confirmed'],
        ]);

        $email = strtolower(trim($validated['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record || ! Hash::check($validated['code'], $record->token) || now()->diffInMinutes($record->created_at) > 30) {
            throw ValidationException::withMessages([
                'code' => ['Invalid or expired 6-digit reset code.'],
            ]);
        }

        $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->firstOrFail();
        $user->update(['password' => Hash::make($validated['password'])]);
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return response()->json(['message' => 'Password reset successfully. You can now sign in.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $shops = $user->shops()->get();

        return response()->json([
            'user' => $this->serializeUser($user),
            'shops' => ShopResource::collection($shops),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    private function serializeUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'avatar_url' => $user->avatar_url,
            'auth_provider' => $user->auth_provider ?? 'email',
            'role' => $user->role,
        ];
    }
}
