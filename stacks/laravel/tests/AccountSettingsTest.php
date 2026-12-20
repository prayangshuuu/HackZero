<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class AccountSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public function test_account_pages_require_sign_in_and_email_changes_require_the_current_password(): void
    {
        $password = bin2hex(random_bytes(16));
        $member = $this->member('profile@example.test', $password);

        $this->get('/profile')->assertRedirect('/sign-in');
        $this->get('/profile/security')->assertRedirect('/sign-in');
        $this->get('/profile/photo')->assertRedirect('/sign-in');
        $this->actingAs($member)->get('/profile')->assertOk()->assertSee('Account settings')->assertSee('Photo');

        $details = ['name' => 'Updated name', 'email' => 'UPDATED@example.test'];
        $this->from('/profile')->patch('/profile', $details)->assertRedirect('/profile')
            ->assertSessionHasErrorsIn('profileUpdate', ['current_password']);
        $this->assertSame('profile@example.test', $member->fresh()->email);
        $this->patch('/profile', $details + ['current_password' => $password, 'is_staff' => true])
            ->assertRedirect('/profile');
        $this->assertSame('updated@example.test', $member->fresh()->email);
        $this->assertSame('Updated name', $member->fresh()->name);
        $this->assertFalse($member->fresh()->is_staff);
    }

    public function test_password_change_rotates_remember_tokens_and_passwords_are_never_flashed(): void
    {
        $password = bin2hex(random_bytes(16));
        $newPassword = bin2hex(random_bytes(16));
        $member = $this->member('password@example.test', $password);
        $details = ['password' => $newPassword, 'password_confirmation' => $newPassword];

        $this->actingAs($member)->from('/profile')->put('/profile/password', $details + ['current_password' => 'invalid'])
            ->assertRedirect('/profile')->assertSessionHasErrorsIn('updatePassword', ['current_password'])
            ->assertSessionMissing('_old_input.current_password')->assertSessionMissing('_old_input.password');
        $this->assertTrue(Hash::check($password, $member->fresh()->password));
        $this->put('/profile/password', $details + ['current_password' => $password])->assertRedirect('/profile#password-form');
        $this->assertTrue(Hash::check($newPassword, $member->fresh()->password));
        $this->assertNotEmpty($member->fresh()->getRememberToken());
        $this->assertAuthenticatedAs($member);
    }

    public function test_sign_in_history_and_export_are_owner_scoped(): void
    {
        $password = bin2hex(random_bytes(16));
        $member = $this->member('history@example.test', $password);
        $other = $this->member('other@example.test', $password);
        DB::table('account_sign_ins')->insert([
            'user_id' => $other->id, 'device' => 'Other member browser', 'ip_address' => '192.0.2.33', 'signed_in_at' => now(),
        ]);

        $this->withHeader('User-Agent', 'Chrome/140 Linux')
            ->post('/sign-in', ['email' => $member->email, 'password' => $password])->assertRedirect('/dashboard');
        $this->get('/profile/security')->assertOk()->assertSee('Chrome on Linux')->assertDontSee('Other member browser');
        $this->post('/profile/export')->assertOk()->assertHeader('Content-Disposition', 'attachment; filename="hackzero-account.json"')
            ->assertJsonPath('email', $member->email)->assertJsonPath('recent_sign_ins.0.device', 'Chrome on Linux')
            ->assertJsonCount(1, 'recent_sign_ins')->assertJsonMissingPath('password');
    }

    public function test_photo_is_private_validated_and_removable(): void
    {
        $password = bin2hex(random_bytes(16));
        $member = $this->member('photo@example.test', $password);
        $other = $this->member('other-photo@example.test', $password);

        $this->actingAs($member)->from('/profile')->patch('/profile/photo', [
            'photo' => UploadedFile::fake()->createWithContent('profile.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>'),
        ])->assertRedirect('/profile')->assertSessionHasErrorsIn('photoUpdate', ['photo']);

        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/z7kAAAAASUVORK5CYII=', true);
        $this->patch('/profile/photo', ['photo' => UploadedFile::fake()->createWithContent('profile.png', $png)])
            ->assertRedirect('/profile');
        $this->get('/profile/photo')->assertOk()->assertHeader('Content-Type', 'image/png')->assertContent($png);
        $this->actingAs($other)->get('/profile/photo')->assertNotFound();
        $this->actingAs($member)->delete('/profile/photo')->assertRedirect('/profile');
        $this->get('/profile/photo')->assertNotFound();
    }

    public function test_account_deletion_requires_password_and_revokes_access(): void
    {
        $password = bin2hex(random_bytes(16));
        $member = $this->member('delete@example.test', $password);
        $other = $this->member('survivor@example.test', $password);

        $this->actingAs($member)->from('/profile')->delete('/profile', ['current_password' => 'invalid'])
            ->assertRedirect('/profile')->assertSessionHasErrorsIn('userDeletion', ['current_password']);
        $this->assertModelExists($member);
        $this->delete('/profile', ['current_password' => $password])->assertRedirect('/');
        $this->assertGuest();
        $this->assertModelMissing($member);
        $this->assertModelExists($other);
    }

    public function test_ending_other_database_sessions_preserves_the_current_member_and_unrelated_sessions(): void
    {
        config(['session.driver' => 'database']);
        $password = bin2hex(random_bytes(16));
        $member = $this->member('sessions@example.test', $password);
        $other = $this->member('other-session@example.test', $password);
        DB::table('sessions')->insert([
            ['id' => 'old-member-session', 'user_id' => $member->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'other-member-session', 'user_id' => $other->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $this->actingAs($member)->from('/profile/security')->delete('/profile/security/sessions', ['current_password' => 'invalid'])
            ->assertRedirect('/profile/security')->assertSessionHasErrorsIn('userSessions', ['current_password']);
        $this->assertDatabaseHas('sessions', ['id' => 'old-member-session']);

        $this->delete('/profile/security/sessions', ['current_password' => $password])->assertRedirect('/profile/security');
        $this->assertDatabaseMissing('sessions', ['id' => 'old-member-session']);
        $this->assertDatabaseHas('sessions', ['id' => 'other-member-session']);
        $this->assertAuthenticatedAs($member);
    }

    private function member(string $email, string $password): User
    {
        $member = new User;
        $member->name = 'Test member';
        $member->email = $email;
        $member->password = $password;
        $member->save();

        return $member;
    }
}
