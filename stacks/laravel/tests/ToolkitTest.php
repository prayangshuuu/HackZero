<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\DB;

final class ToolkitTest extends TestCase
{
    use RefreshDatabase;

    private const TOOLS = '/dashboard/tools';

    private User $owner;

    private User $other;

    protected function setUp(): void
    {
        parent::setUp();

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $this->owner = $this->account('toolkit-owner');
        $this->other = $this->account('toolkit-other');
    }

    private function account(string $name): User
    {
        $user = new User;
        $user->name = $name;
        $user->email = $name.'@example.test';
        $user->save();

        return $user;
    }

    public function test_metrics_count_only_the_signed_in_account(): void
    {
        $this->get(self::TOOLS)->assertRedirect('/sign-in');
        DB::table('workspace_projects')->insert([
            ['user_id' => $this->owner->id, 'title' => 'Mine'],
            ['user_id' => $this->other->id, 'title' => 'Theirs'],
        ]);
        DB::table('workspace_files')->insert(['user_id' => $this->other->id, 'name' => 'a.txt', 'content' => 'eA==']);
        DB::table('toolkit_tasks')->insert([
            ['user_id' => $this->owner->id, 'title' => 'Open', 'done' => false],
            ['user_id' => $this->owner->id, 'title' => 'Done', 'done' => true],
            ['user_id' => $this->other->id, 'title' => 'Other', 'done' => false],
        ]);
        DB::table('workspace_notifications')->insert([
            ['user_id' => $this->owner->id, 'kind' => 'k', 'text' => 't', 'read' => false],
            ['user_id' => $this->owner->id, 'kind' => 'k', 'text' => 't', 'read' => true],
        ]);

        $metrics = $this->actingAs($this->owner)->get(self::TOOLS)->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')->viewData('metrics');
        $this->assertSame(['Projects' => 1, 'Private files' => 0, 'Open tasks' => 1, 'Unread notifications' => 1], $metrics);
    }

    public function test_task_mutations_are_validated_bounded_and_owner_scoped(): void
    {
        $tasks = self::TOOLS.'/tasks';
        $this->post($tasks, ['title' => 'Guest'])->assertRedirect('/sign-in');
        $this->actingAs($this->owner)->postJson($tasks, ['title' => ' '])
            ->assertUnprocessable()->assertJsonValidationErrors('title');
        $this->postJson($tasks, ['title' => str_repeat('x', 121)])->assertUnprocessable();
        $this->post($tasks, ['title' => 'Owner task'])->assertRedirect($tasks);
        $id = DB::table('toolkit_tasks')->value('id');
        $action = $tasks.'/'.$id;

        $this->actingAs($this->other)->get($tasks)->assertDontSee('Owner task');
        $this->post($action, ['intent' => 'delete'])->assertNotFound();
        $this->post($action, ['intent' => 'complete'])->assertNotFound();

        $this->actingAs($this->owner)->get($action)->assertMethodNotAllowed();
        $this->post($action, ['intent' => 'archive'])->assertBadRequest();
        foreach (['complete' => true, 'reopen' => false] as $intent => $done) {
            $this->post($action, ['intent' => $intent])->assertRedirect($tasks);
            $this->assertDatabaseHas('toolkit_tasks', ['id' => $id, 'done' => $done]);
        }
        $this->post($action, ['intent' => 'complete']);
        $this->get($tasks)->assertSee('<s>Owner task</s> · Done', false)->assertSee('Reopen');
        $this->post($action, ['intent' => 'delete'])->assertRedirect($tasks);
        $this->assertDatabaseCount('toolkit_tasks', 0);

        DB::table('toolkit_tasks')->insert(array_fill(0, 50, ['user_id' => $this->owner->id, 'title' => 'Bulk']));
        $this->postJson($tasks, ['title' => 'One too many'])->assertUnprocessable()->assertJsonValidationErrors('title');
        $this->assertDatabaseCount('toolkit_tasks', 50);
    }

    public function test_text_tools_format_json_without_storing_input(): void
    {
        $text = self::TOOLS.'/text';
        $this->post($text, ['text' => 'x'])->assertRedirect('/sign-in');

        $response = $this->actingAs($this->owner)->post($text, ['text' => "{\"name\": \"<demo>\", \"empty\": {}}\nsecond"])
            ->assertOk();
        $this->assertSame(2, $response->viewData('result')->lines);
        $this->assertNull($response->viewData('result')->json);

        $response = $this->post($text, ['text' => '{"name": "<demo>", "empty": {}, "list": []}'])
            ->assertOk()->assertSee('&lt;demo&gt;', false)->assertDontSee('<demo>', false);
        $this->assertSame(6, $response->viewData('result')->words);
        $this->assertStringContainsString('"empty": {}', $response->viewData('result')->json);

        $this->post($text, ['text' => str_repeat('x', 12001)])->assertUnprocessable()->assertSee('12000');
        $this->post($text, ['text' => ''])->assertUnprocessable();
        $this->assertNull(session('_old_input'));
        $this->assertDatabaseCount('toolkit_tasks', 0);
    }
}
