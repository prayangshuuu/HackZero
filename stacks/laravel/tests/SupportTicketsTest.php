<?php

namespace Tests;

use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;

final class SupportTicketsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    private function makeUser(string $email, bool $isStaff): User
    {
        $user = new User;
        $user->forceFill([
            'name' => $isStaff ? 'Staff' : 'Member',
            'email' => $email,
            'password' => Hash::make('password'),
            'is_staff' => $isStaff,
            'is_demo' => false,
        ])->save();

        return $user;
    }

    public function test_support_tickets_api_ownership_and_staff_assignment(): void
    {
        $member1 = $this->makeUser('member_t1@example.test', false);
        $member2 = $this->makeUser('member_t2@example.test', false);
        $staff = $this->makeUser('staff_t@example.test', true);

        $tok1 = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $member1->email,
            'password' => 'password',
        ])->json('token');

        $tok2 = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $member2->email,
            'password' => 'password',
        ])->json('token');

        $staffTok = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $staff->email,
            'password' => 'password',
        ])->json('token');

        $created = $this->withToken($tok1)->postJson('/api/v1/support-tickets', [
            'subject' => 'API question',
            'description' => 'How to auth?',
            'priority' => 'high',
        ])->assertCreated();

        $id = $created->json('ticket.id');

        $this->withToken($tok2)
            ->getJson('/api/v1/support-tickets/'.$id)
            ->assertStatus(403);

        $this->withToken($tok1)
            ->patchJson('/api/v1/support-tickets/'.$id, ['status' => 'closed'])
            ->assertStatus(403);

        $this->withToken($staffTok)
            ->patchJson('/api/v1/support-tickets/'.$id, [
                'status' => 'in_progress',
                'assignedToId' => (string) $staff->id,
                'assignedToName' => $staff->name,
            ])
            ->assertOk()
            ->assertJsonPath('ticket.status', 'in_progress')
            ->assertJsonPath('ticket.assignedToName', $staff->name);

        $this->withToken($tok2)->deleteJson('/api/v1/support-tickets/'.$id)->assertForbidden();
        $this->withToken($tok1)->deleteJson('/api/v1/support-tickets/'.$id)->assertNoContent();
        $this->withToken($tok1)->getJson('/api/v1/support-tickets/'.$id)->assertNotFound();
    }

    public function test_ticket_owner_can_view_edit_and_delete_from_the_portal(): void
    {
        $owner = $this->makeUser('owner@example.test', false);
        $visitor = $this->makeUser('visitor@example.test', false);
        $this->actingAs($owner)->post(route('support.store'), [
            'subject' => 'An account question', 'description' => 'Original question', 'priority' => 'medium',
        ])->assertRedirect();
        $ticket = SupportTicket::query()->sole();

        $this->actingAs($visitor)->get(route('support.show', $ticket->id))->assertNotFound();
        $this->delete(route('support.destroy', $ticket->id), ['confirm' => 1])->assertNotFound();
        $this->actingAs($owner)->get(route('support.show', $ticket->id))->assertOk()->assertSee('Original question');
        $this->patch(route('support.content', $ticket->id), [
            'subject' => 'Updated account question', 'description' => 'Updated question',
        ])->assertRedirect(route('support.show', $ticket->id));
        $this->assertSame('Updated question', $ticket->fresh()->description);
        $this->delete(route('support.destroy', $ticket->id), ['confirm' => 1])->assertRedirect(route('support.index'));
        $this->assertModelMissing($ticket);
    }
}
