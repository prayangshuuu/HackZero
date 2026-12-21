<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

final class UserManagementController
{
    public function index(Request $request): View
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::in(['member', 'staff'])],
        ]);
        $search = $data['search'] ?? '';
        $role = $data['role'] ?? '';
        $accounts = User::query()->where('is_demo', false)
            ->when($search !== '', fn ($query) => $query->where(
                fn ($filter) => $filter->whereLike('name', '%'.$search.'%')->orWhereLike('email', '%'.$search.'%')
            ))
            ->when($role !== '', fn ($query) => $query->where('is_staff', $role === 'staff'))
            ->orderByDesc('id')->simplePaginate(25)->withQueryString();

        return view('users.index', compact('accounts', 'search', 'role'));
    }

    public function create(): View
    {
        return view('users.form', ['account' => null]);
    }

    public function store(Request $request): RedirectResponse
    {
        $account = new User;
        $this->save($request, $account);

        return to_route('users.show', $account)->with('status', 'User created.');
    }

    public function show(User $user): View
    {
        abort_if($user->is_demo, 404);

        return view('users.show', ['account' => $user]);
    }

    public function edit(Request $request, User $user): View
    {
        $this->requireManagedUser($request, $user);

        return view('users.form', ['account' => $user]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $this->requireManagedUser($request, $user);
        $this->save($request, $user);

        return to_route('users.show', $user)->with('status', 'User updated.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $this->requireManagedUser($request, $user);
        $request->validate(['confirm' => ['accepted']]);

        DB::transaction(function () use ($request, $user): void {
            $this->lockOperators($request);
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);
            DB::table('password_reset_tokens')->where('email', $locked->email)->delete();
            DB::table(config('session.table', 'sessions'))->where('user_id', $locked->id)->delete();
            $locked->delete();
        });

        return to_route('users.index')->with('status', 'User deleted.');
    }

    private function save(Request $request, User $account): void
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower($request->input('email'))]);
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:254', Rule::unique('users')->ignore($account)],
            'role' => ['required', Rule::in(['member', 'staff'])],
            'password' => [$account->exists ? 'nullable' : 'required', 'string', 'min:12', 'max:72', 'confirmed'],
        ]);
        $password = $data['password'] ?? null;
        if ($password !== null && (strlen($password) > 72 || str_contains($password, "\0"))) {
            throw ValidationException::withMessages(['password' => 'Enter a password of up to 72 bytes without null characters.']);
        }

        try {
            DB::transaction(function () use ($request, $account, $data, $password): void {
                $this->lockOperators($request);
                if ($account->exists) {
                    $account->setRawAttributes(User::query()->lockForUpdate()->findOrFail($account->id)->getAttributes(), true);
                }
                $account->name = $data['name'];
                $account->email = $data['email'];
                $account->is_staff = $data['role'] === 'staff';
                if ($account->isDirty('email')) {
                    $account->email_verified_at = null;
                }
                if ($password !== null) {
                    $account->password = $password;
                }

                if ($account->exists && $account->isDirty(['email', 'is_staff', 'password'])) {
                    DB::table('password_reset_tokens')->where('email', $account->getOriginal('email'))->delete();
                    DB::table('email_sign_in_codes')->where('user_id', $account->id)->delete();
                    DB::table('api_tokens')->where('user_id', $account->id)->delete();
                    if (Schema::hasTable('passkeys')) {
                        DB::table('passkeys')->where('user_id', $account->id)->delete();
                    }
                    DB::table(config('session.table', 'sessions'))->where('user_id', $account->id)->delete();
                    $account->setRememberToken(Str::random(60));
                }

                $account->save();
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'An account already uses this email.']);
        }
    }

    private function lockOperators(Request $request): void
    {
        $staffIds = User::query()->where('is_staff', true)->where('is_demo', false)
            ->orderBy('id')->lockForUpdate()->pluck('id');
        abort_unless($staffIds->contains($request->user()->id), 403);
    }

    private function requireManagedUser(Request $request, User $user): void
    {
        abort_if($user->is_demo, 404);
        abort_if($request->user()->is($user), 403, 'Manage your own identity in Account settings.');
    }
}
