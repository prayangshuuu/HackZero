<?php

namespace App\Http\Controllers;

use App\Models\AccountSignIn;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

final class AccountSettingsController
{
    public function edit(Request $request): View
    {
        $user = $request->user();

        return view('profile.edit', [
            'user' => $user,
            'hasPhoto' => $this->photos($user)->exists(),
        ]);
    }

    public function security(Request $request): View
    {
        return view('profile.security', [
            'signIns' => AccountSignIn::recent($request->user()),
            'canEndSessions' => ! $request->user()->is_demo && config('session.driver') === 'database',
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();
        $rules = ['name' => ['required', 'string', 'max:120']];

        if (! $user->is_demo) {
            if (is_string($request->input('email'))) {
                $request->merge(['email' => Str::lower($request->input('email'))]);
            }

            $rules['email'] = ['required', 'email', 'max:254', Rule::unique('users', 'email')->ignore($user)];
        }

        $details = $request->validateWithBag('profileUpdate', $rules);
        $user->name = $details['name'];

        if (isset($details['email']) && $user->email !== $details['email']) {
            $this->requireCurrentPassword($request, $user, 'profileUpdate');
            $user->email = $details['email'];
            $user->email_verified_at = null;
        }

        try {
            DB::transaction(function () use ($user): void {
                if ($user->isDirty('email')) {
                    $oldEmail = $user->getOriginal('email');
                    User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
                    DB::table('password_reset_tokens')->where('email', $oldEmail)->delete();
                    DB::table('email_sign_in_codes')->where('user_id', $user->id)->delete();
                }

                $user->save();
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'An account already uses this email.'])->errorBag('profileUpdate');
        }

        if ($user->wasChanged(['name', 'email'])) {
            event('account.profile.updated', [$user->id]);
        }

        return to_route('profile.edit')->with('status', 'Profile saved.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $user = $request->user();
        $this->requireCurrentPassword($request, $user, 'updatePassword');

        $details = $request->validateWithBag('updatePassword', [
            'password' => ['required', 'string', 'min:12', 'max:72', 'confirmed'],
        ]);

        if (strlen($details['password']) > 72 || str_contains($details['password'], "\0")) {
            throw ValidationException::withMessages(['password' => 'Enter a password of up to 72 bytes without null characters.'])->errorBag('updatePassword');
        }

        $user->password = $details['password'];
        $user->setRememberToken(Str::random(60));
        $user->save();

        $this->endOtherSessions($request, $user);

        event('account.password.updated', [$user->id]);

        return redirect()->to(route('profile.edit').'#password-form')->with('status', 'Password changed.');
    }

    public function destroyOtherSessions(Request $request): RedirectResponse
    {
        abort_unless(config('session.driver') === 'database', 404);
        $user = $request->user();
        $this->requireCurrentPassword($request, $user, 'userSessions');
        $user->setRememberToken(Str::random(60));
        $user->save();
        $this->endOtherSessions($request, $user);

        return to_route('profile.security')->with('status', 'Other browser sessions signed out.');
    }

    public function photo(Request $request): Response
    {
        $photo = $this->photos($request->user())->first();
        abort_if($photo === null, 404);

        return response(base64_decode($photo->content, true), 200, [
            'Content-Type' => $photo->media_type,
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; sandbox",
        ]);
    }

    public function updatePhoto(Request $request): RedirectResponse
    {
        $request->validateWithBag('photoUpdate', [
            'photo' => ['required', 'image', 'mimetypes:image/jpeg,image/png,image/webp', 'max:2048'],
        ]);

        $file = $request->file('photo');
        DB::table('account_photos')->upsert([
            'user_id' => $request->user()->id,
            'media_type' => $file->getMimeType(),
            'content' => base64_encode($file->getContent()),
        ], ['user_id'], ['media_type', 'content']);

        return to_route('profile.edit')->with('status', 'Photo saved.');
    }

    public function destroyPhoto(Request $request): RedirectResponse
    {
        $this->photos($request->user())->delete();

        return to_route('profile.edit')->with('status', 'Photo removed.');
    }

    public function export(Request $request): JsonResponse
    {
        $user = $request->user();
        $photo = $this->photos($user)->first(['media_type', 'content']);

        return response()->json([
            'name' => $user->name,
            'email' => $user->email,
            'joined_at' => $user->created_at,
            'recent_sign_ins' => AccountSignIn::recent($user),
            'photo' => $photo,
        ], 200, [
            'Content-Disposition' => 'attachment; filename="hackzero-account.json"',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();
        $this->requireCurrentPassword($request, $user, 'userDeletion');
        $user->delete();

        Auth::guard('web')->logoutCurrentDevice();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('home')->with('status', 'Account deleted.');
    }

    private function photos(User $user): Builder
    {
        return DB::table('account_photos')->where('user_id', $user->id);
    }

    private function endOtherSessions(Request $request, User $user): void
    {
        $request->session()->regenerate(true);

        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->delete();
        }
    }

    private function requireCurrentPassword(Request $request, User $user, string $errorBag): void
    {
        abort_if($user->is_demo, 403);

        $validated = $request->validateWithBag($errorBag, [
            'current_password' => ['required', 'string', 'max:72'],
        ]);

        $password = $validated['current_password'];
        if (strlen($password) > 72 || str_contains($password, "\0") || ! Hash::check($password, $user->getAuthPassword())) {
            throw ValidationException::withMessages(['current_password' => 'The current password was not accepted.'])->errorBag($errorBag);
        }
    }
}
