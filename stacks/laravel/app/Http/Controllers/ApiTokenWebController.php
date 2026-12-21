<?php

namespace App\Http\Controllers;

use App\Models\ApiToken;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

final class ApiTokenWebController
{
    public function index(Request $request): Response
    {
        return $this->page($request);
    }

    public function store(Request $request): Response
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'expires_at' => ['required', 'integer', Rule::in([30, 60, 90])],
            'abilities' => ['required', 'array', 'list', 'min:1', 'max:2'],
            'abilities.*' => ['required', 'string', 'distinct:strict', Rule::in(['read', 'write'])],
        ], [
            'abilities.required' => 'Choose at least one permission.',
        ]);

        [$raw] = ApiToken::issue($request->user(), [
            'name' => $data['name'],
            'days' => (int) $data['expires_at'],
            'abilities' => $data['abilities'],
        ]);

        // Deliver the plaintext in this response only. The session and database never receive it.
        return $this->page($request, $raw);
    }

    public function update(Request $request, string $token): RedirectResponse
    {
        $record = ApiToken::query()->whereBelongsTo($request->user())->findOrFail($token);
        $data = $request->validate(['name' => ['required', 'string', 'max:255']]);
        $record->name = $data['name'];
        $record->save();

        return to_route('api-tokens.index')->with('status', 'Token renamed.');
    }

    public function destroy(Request $request, string $token): RedirectResponse
    {
        ApiToken::query()->whereBelongsTo($request->user())->findOrFail($token)->delete();

        return to_route('api-tokens.index')->with('status', 'Token deleted.');
    }

    private function page(Request $request, ?string $raw = null): Response
    {
        $tokens = ApiToken::query()
            ->whereBelongsTo($request->user())
            ->latest('id')
            ->simplePaginate(20);

        return response()->view('profile.api-tokens', [
            'tokens' => $tokens,
            'plainTextToken' => $raw,
        ], $raw === null ? 200 : 201)->header('Cache-Control', 'private, no-store');
    }
}
