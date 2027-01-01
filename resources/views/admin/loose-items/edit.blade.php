@extends('layouts.admin')

@section('title', 'Edit: '.$looseItem->name)

@section('topbar-actions')
    <a href="{{ route('admin.loose-items.index') }}" class="btn btn-outline">← Back to list</a>
@endsection

@section('content')
    <div class="card">
        <form method="POST" action="{{ route('admin.loose-items.update', $looseItem) }}" enctype="multipart/form-data">
            @csrf
            @method('PUT')
            @include('admin.loose-items._form', ['looseItem' => $looseItem])
            <div style="margin-top:16px;">
                <button type="submit" class="btn">Save Changes</button>
            </div>
        </form>
    </div>
@endsection
