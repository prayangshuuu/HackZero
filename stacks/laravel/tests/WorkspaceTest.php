<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

final class WorkspaceTest extends TestCase
{
    use RefreshDatabase;

    private const WORKSPACE = '/dashboard/workspace';

    private User $owner;

    private User $other;

    protected function setUp(): void
    {
        parent::setUp();

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $this->owner = $this->account('owner');
        $this->other = $this->account('other');
    }

    private function account(string $name, bool $staff = false): User
    {
        $user = new User;
        $user->name = $name;
        $user->email = $name.'@example.test';
        $user->is_staff = $staff;
        $user->save();

        return $user;
    }

    public function test_project_crud_is_private_and_validated(): void
    {
        $path = self::WORKSPACE;
        $this->get($path)->assertRedirect('/sign-in');
        $this->actingAs($this->owner)->postJson($path.'/projects', ['title' => ' '])
            ->assertUnprocessable()->assertJsonValidationErrors('title');
        $this->post($path.'/projects', ['title' => 'Private plan', 'notes' => 'Original'])
            ->assertRedirect($path);
        $id = DB::table('workspace_projects')->value('id');
        $project = $path.'/projects/'.$id;
        $this->get($path)->assertSee('Private plan');

        $this->actingAs($this->other)->get($path)->assertDontSee('Private plan');
        $this->get($project)->assertNotFound();
        $this->put($project, ['title' => 'Wrong owner'])->assertNotFound();
        $this->delete($project)->assertNotFound();

        $this->actingAs($this->owner)->get($project)->assertSee('Original');
        $this->put($project, ['title' => 'Edited'])->assertRedirect($path);
        $this->assertDatabaseHas('workspace_projects', ['id' => $id, 'title' => 'Edited']);
        $this->delete($project)->assertRedirect($path);
        $this->assertDatabaseCount('workspace_projects', 0);
    }

    public function test_files_are_size_limited_private_attachments(): void
    {
        $path = self::WORKSPACE;
        $large = UploadedFile::fake()->createWithContent('large.bin', str_repeat('a', 256 * 1024 + 1));
        $this->actingAs($this->owner)->postJson($path.'/files', ['file' => $large])
            ->assertUnprocessable()->assertJsonValidationErrors('file');

        $file = UploadedFile::fake()->createWithContent('notes.txt', "test bytes\0");
        $this->post($path.'/files', ['file' => $file])->assertRedirect($path);
        $id = DB::table('workspace_files')->value('id');
        $download = $path.'/files/'.$id;
        $this->assertDatabaseHas('workspace_notifications', ['user_id' => $this->owner->id, 'kind' => 'File uploaded']);

        $this->actingAs($this->other)->get($download)->assertNotFound();
        $this->delete($download)->assertNotFound();
        $response = $this->actingAs($this->owner)->get($download)
            ->assertDownload('notes.txt')->assertHeader('Content-Type', 'application/octet-stream');
        $this->assertSame("test bytes\0", $response->getContent());
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->delete($download)->assertRedirect($path);
        $this->get($download)->assertNotFound();
    }

    public function test_email_preview_and_read_state_are_owner_scoped(): void
    {
        $path = self::WORKSPACE;
        $this->actingAs($this->owner)->post($path.'/email', ['intent' => 'preview', 'message' => 'Private preview'])
            ->assertRedirect($path);
        $this->get($path)->assertSee('Private preview')->assertSee('Unread');
        $this->actingAs($this->other)->get($path)->assertDontSee('Private preview');
        $this->post($path.'/notifications/read')->assertRedirect($path);
        $this->assertDatabaseHas('workspace_notifications', ['user_id' => $this->owner->id, 'read' => false]);
        $this->post($path.'/email', ['intent' => 'deliver', 'message' => 'Denied'])->assertForbidden();

        $this->actingAs($this->owner)->post($path.'/notifications/read')->assertRedirect($path);
        $this->assertDatabaseHas('workspace_notifications', ['user_id' => $this->owner->id, 'read' => true]);
    }

    public function test_staff_delivery_uses_only_the_configured_recipient(): void
    {
        config([
            'mail.mailers.workspace.transport' => 'array',
            'mail.mailers.workspace.host' => 'smtp.example.test',
            'mail.mailers.workspace.username' => 'test-user',
            'mail.mailers.workspace.password' => bin2hex(random_bytes(12)),
            'mail.workspace.sender' => 'sender@example.test',
            'mail.workspace.recipient' => 'operator@example.test',
        ]);

        $path = self::WORKSPACE;
        $staff = $this->account('staff', staff: true);
        $this->actingAs($staff)->post($path.'/email', [
            'intent' => 'deliver',
            'message' => 'Fictional test message',
            'recipient' => 'ignored@example.test',
        ])->assertRedirect($path);

        $message = Mail::mailer('workspace')->getSymfonyTransport()->messages()->sole()->getOriginalMessage();
        $this->assertSame('operator@example.test', $message->getTo()[0]->getAddress());
        $this->assertStringContainsString('Fictional test message', $message->getTextBody());
        $this->assertDatabaseHas('workspace_notifications', ['user_id' => $staff->id, 'text' => 'Accepted by the mail transport']);
    }
}
