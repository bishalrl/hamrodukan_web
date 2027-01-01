@extends('layouts.admin')

@section('title', 'Add Loose Item')

@section('topbar-actions')
    <a href="{{ route('admin.loose-items.index') }}" class="btn btn-outline">← Back to list</a>
@endsection

@section('content')
    <div class="card">
        <form method="POST" action="{{ route('admin.loose-items.store') }}" enctype="multipart/form-data">
            @csrf
            @include('admin.loose-items._form')
            <div style="margin-top:16px;">
                <button type="submit" class="btn">Create Loose Item</button>
            </div>
        </form>
    </div>
@endsection
