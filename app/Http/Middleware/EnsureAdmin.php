<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isAdmin() || ! $user->is_active) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'Admin privileges required.',
                    'code' => 'FORBIDDEN',
                ], 403);
            }

            return redirect()->route('admin.login')->withErrors([
                'email' => 'Please sign in with an administrator account.',
            ]);
        }

        return $next($request);
    }
}
