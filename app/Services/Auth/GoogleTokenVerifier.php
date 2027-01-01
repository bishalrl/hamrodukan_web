<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class GoogleTokenVerifier
{
    /**
     * Verifies a Google Identity Services (GIS) ID token via Google's tokeninfo endpoint.
     *
     * @return array{google_id: string, email: string, name: string, avatar_url: ?string}
     */
    public function verify(string $idToken): array
    {
        $response = Http::timeout(6)->get('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $idToken,
        ]);

        if (! $response->ok()) {
            throw new RuntimeException('Unable to verify Google sign-in token.');
        }

        $payload = $response->json();
        if (! is_array($payload) || empty($payload['sub']) || empty($payload['email'])) {
            throw new RuntimeException('Google token payload is missing required user claims.');
        }

        $expectedClientId = trim((string) config('hamropasal.google.client_id', ''));
        if ($expectedClientId !== '' && (($payload['aud'] ?? '') !== $expectedClientId)) {
            throw new RuntimeException('Google token audience does not match this application.');
        }

        $emailVerified = $payload['email_verified'] ?? false;
        if ($emailVerified !== true && $emailVerified !== 'true' && $emailVerified !== 1 && $emailVerified !== '1') {
            throw new RuntimeException('Google account email is not verified.');
        }

        $email = strtolower(trim((string) $payload['email']));
        $name = trim((string) ($payload['name'] ?? strstr($email, '@', true) ?: 'Shop Owner'));

        return [
            'google_id' => (string) $payload['sub'],
            'email' => $email,
            'name' => $name,
            'avatar_url' => ! empty($payload['picture']) ? (string) $payload['picture'] : null,
        ];
    }
}
