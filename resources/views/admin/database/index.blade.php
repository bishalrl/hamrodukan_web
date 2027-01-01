@extends('layouts.admin')

@section('title', 'Database Manager')

@section('topbar-actions')
    @if ($connection === 'sqlite' && $dbSizeKb !== null)
        <a href="{{ route('admin.database.backup') }}" class="btn btn-saffron">Download SQLite Backup ({{ $dbSizeKb }} KB)</a>
    @endif
@endsection

@section('content')
    <div class="card" style="margin-bottom:16px;">
        <div class="flex-between">
            <div>
                <strong>Connection:</strong> <span class="badge badge-teal">{{ strtoupper($connection) }}</span>
                @if ($dbPath)
                    <span class="muted" style="margin-left:8px;">{{ $dbPath }}</span>
                @endif
            </div>
            <div class="muted">{{ $tables->count() }} managed tables</div>
        </div>
    </div>

    <div class="card">
        <div class="table-wrap">
            <table>
                <thead>
                    <tr><th>Table Name</th><th>Rows</th><th>Columns</th><th style="text-align:right;">Actions</th></tr>
                </thead>
                <tbody>
                    @foreach ($tables as $t)
                        <tr>
                            <td><code style="font-weight:700; color:var(--teal);">{{ $t['name'] }}</code></td>
                            <td><strong>{{ number_format($t['rows']) }}</strong></td>
                            <td class="muted">{{ $t['columns'] }}</td>
                            <td>
                                <div class="flex" style="justify-content:flex-end;">
                                    <a href="{{ route('admin.database.table', $t['name']) }}" class="btn btn-sm btn-outline">Browse</a>
                                    <a href="{{ route('admin.database.export', ['table' => $t['name'], 'format' => 'csv']) }}" class="btn btn-sm btn-outline">CSV</a>
                                    <a href="{{ route('admin.database.export', ['table' => $t['name'], 'format' => 'json']) }}" class="btn btn-sm btn-outline">JSON</a>
                                </div>
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    </div>
@endsection
