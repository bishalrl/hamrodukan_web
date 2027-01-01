@extends('layouts.admin')

@section('title', 'Table: '.$table)

@section('topbar-actions')
    <a href="{{ route('admin.database.export', ['table' => $table, 'format' => 'csv']) }}" class="btn btn-outline">Export CSV</a>
    <a href="{{ route('admin.database.export', ['table' => $table, 'format' => 'json']) }}" class="btn btn-outline">Export JSON</a>
    <a href="{{ route('admin.database.index') }}" class="btn btn-outline">← All Tables</a>
@endsection

@section('content')
    <div class="card">
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        @foreach ($columns as $col)
                            <th>{{ $col }}</th>
                        @endforeach
                    </tr>
                </thead>
                <tbody>
                    @forelse ($rows as $row)
                        <tr>
                            @foreach ($columns as $col)
                                @php $val = $row->$col ?? null; @endphp
                                <td style="max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="{{ is_scalar($val) ? $val : json_encode($val) }}">
                                    {{ $val === null ? '—' : \Illuminate\Support\Str::limit((string) $val, 60) }}
                                </td>
                            @endforeach
                        </tr>
                    @empty
                        <tr><td colspan="{{ count($columns) }}" class="muted">Table is empty.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        <div class="pagination">{{ $rows->links() }}</div>
    </div>
@endsection
