<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\View\View;

final class BrandingController
{
    public function index(): View
    {
        $branding = DB::table('platform_branding')->find(1);

        return view('branding.index', compact('branding'));
    }

    public function update(Request $request): RedirectResponse
    {
        $details = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'tagline' => ['nullable', 'string', 'max:160'],
            'accent' => ['required', 'regex:/\A#[0-9a-fA-F]{6}\z/'],
        ]);

        DB::table('platform_branding')->upsert([[
            'id' => 1, 'name' => $details['name'], 'tagline' => $details['tagline'] ?? '',
            'accent' => $details['accent'], 'created_at' => now(), 'updated_at' => now(),
        ]], ['id'], ['name', 'tagline', 'accent', 'updated_at']);

        return to_route('branding.index')->with('status', 'Branding saved.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $request->validate(['confirm' => ['accepted']]);
        DB::table('platform_branding')->where('id', 1)->delete();

        return to_route('branding.index')->with('status', 'Branding restored to defaults.');
    }
}
