<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('support_tickets', function (Blueprint $table): void {
            $table->id();
            $table->string('subject', 160);
            $table->text('description');
            $table->string('status', 20)->default('open')->index();
            $table->string('priority', 16)->default('medium');
            $table->foreignId('requester_id')->index()->constrained('users')->cascadeOnDelete();
            $table->string('requester_name', 150);
            $table->string('assigned_to_id', 64)->nullable();
            $table->string('assigned_to_name', 150)->nullable();
            $table->text('staff_notes')->default('');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_tickets');
    }
};
