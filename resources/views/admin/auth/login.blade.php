<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Login — Hamro Pasal</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: linear-gradient(135deg, #0F5C4C 0%, #0A3E33 100%);
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: 24px;
        }
        .card {
            background: #fff;
            width: 100%;
            max-width: 400px;
            border-radius: 18px;
            padding: 32px;
            box-shadow: 0 20px 50px rgba(0,0,0,0.22);
        }
        .logo {
            width: 48px; height: 48px; border-radius: 12px;
            background: #D97706; color: #fff;
            display: grid; place-items: center;
            font-weight: 800; font-size: 20px; margin-bottom: 16px;
        }
        h1 { font-size: 22px; color: #1C2321; margin-bottom: 4px; }
        p { color: #66706C; font-size: 14px; margin-bottom: 22px; }
        .field { margin-bottom: 14px; }
        label { display: block; font-size: 12px; font-weight: 700; color: #4A5450; margin-bottom: 5px; }
        input[type="email"], input[type="password"] {
            width: 100%; padding: 11px 13px;
            border: 1px solid #DDD8CC; border-radius: 10px; font-size: 14px;
        }
        input:focus { outline: none; border-color: #0F5C4C; box-shadow: 0 0 0 3px #E6F2EF; }
        button {
            width: 100%; padding: 12px; border: none; border-radius: 10px;
            background: #0F5C4C; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer;
            margin-top: 6px;
        }
        button:hover { background: #0A4337; }
        .err {
            background: #FEE2E2; color: #B91C1C; padding: 10px 12px;
            border-radius: 8px; font-size: 13px; margin-bottom: 14px;
        }
        .hint { font-size: 12px; color: #7C8581; text-align: center; margin-top: 18px; }
    </style>
</head>
<body>
    <div class="card">
        <div class="logo">HP</div>
        <h1>Hamro Pasal Admin</h1>
        <p>Manage loose items, images, shops & database.</p>

        @if ($errors->any())
            <div class="err">{{ $errors->first() }}</div>
        @endif

        <form method="POST" action="{{ route('admin.login.submit') }}">
            @csrf
            <div class="field">
                <label for="email">Admin Email</label>
                <input id="email" type="email" name="email" value="{{ old('email', 'admin@hamropasal.app') }}" required autofocus>
            </div>
            <div class="field">
                <label for="password">Password</label>
                <input id="password" type="password" name="password" required>
            </div>
            <button type="submit">Sign In</button>
        </form>

        <div class="hint">Default seeded credentials are in <code>.env.example</code>.</div>
    </div>
</body>
</html>
