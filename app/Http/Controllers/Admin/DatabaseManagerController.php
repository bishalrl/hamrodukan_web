<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DatabaseManagerController extends Controller
{
    /** @var array<int, string> */
    private array $allowedTables = [
        'categories',
        'loose_items',
        'shops',
        'products',
        'customers',
        'sales',
        'sale_items',
        'ledger_entries',
        'purchases',
        'purchase_items',
        'supplier_dues',
        'expenses',
        'stock_movements',
        'online_orders',
        'sync_logs',
        'users',
    ];

    public function index(): View
    {
        $connection = config('database.default');
        $dbPath = $connection === 'sqlite' ? config('database.connections.sqlite.database') : null;
        $dbSizeKb = ($dbPath && is_file($dbPath)) ? round(filesize($dbPath) / 1024, 1) : null;

        $tables = collect($this->allowedTables)
            ->filter(fn (string $table) => Schema::hasTable($table))
            ->map(fn (string $table) => [
                'name' => $table,
                'rows' => DB::table($table)->count(),
                'columns' => count(Schema::getColumnListing($table)),
            ])
            ->values();

        return view('admin.database.index', compact('tables', 'connection', 'dbPath', 'dbSizeKb'));
    }

    public function showTable(string $table): View
    {
        abort_unless(in_array($table, $this->allowedTables, true) && Schema::hasTable($table), 404);

        $columns = Schema::getColumnListing($table);
        $rows = DB::table($table)
            ->orderByDesc(in_array('id', $columns, true) ? 'id' : $columns[0])
            ->paginate(30);

        return view('admin.database.table', compact('table', 'columns', 'rows'));
    }

    public function exportTable(Request $request, string $table): StreamedResponse
    {
        abort_unless(in_array($table, $this->allowedTables, true) && Schema::hasTable($table), 404);

        $format = $request->query('format', 'csv');
        $columns = Schema::getColumnListing($table);

        if ($format === 'json') {
            $data = DB::table($table)->get();

            return response()->streamDownload(function () use ($data) {
                echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            }, "{$table}-".now()->format('Y-m-d').'.json', ['Content-Type' => 'application/json']);
        }

        return response()->streamDownload(function () use ($table, $columns) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, $columns);
            foreach (DB::table($table)->cursor() as $row) {
                $arr = [];
                foreach ($columns as $col) {
                    $val = $row->$col ?? null;
                    $arr[] = is_array($val) || is_object($val) ? json_encode($val) : $val;
                }
                fputcsv($handle, $arr);
            }
            fclose($handle);
        }, "{$table}-".now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv']);
    }

    public function downloadBackup(): BinaryFileResponse
    {
        abort_unless(config('database.default') === 'sqlite', 404, 'Binary backup download is available for SQLite connections.');
        $path = config('database.connections.sqlite.database');
        abort_unless($path && is_file($path), 404, 'SQLite database file not found.');

        return response()->download($path, 'hamropasal-backup-'.now()->format('Y-m-d-His').'.sqlite');
    }
}
