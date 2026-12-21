<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

final class PasskeySettingsController
{
    public function index(Request $request): View
    {
        abort_if($request->user()->is_demo, 403);

        return view('passkeys.index', [
            'passkeys' => $request->user()->passkeys()->latest('id')->get(),
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        abort_if($request->user()->is_demo, 403);
        $data = $request->validate(['name' => ['required', 'string', 'max:80']]);
        $passkey = $request->user()->passkeys()->findOrFail($id);
        $passkey->name = $data['name'];
        $passkey->save();

        return to_route('passkeys.index')->with('status', 'Passkey renamed.');
    }
}
