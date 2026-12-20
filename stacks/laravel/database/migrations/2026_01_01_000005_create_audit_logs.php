<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('actor_id', 64);
            $table->string('actor_name', 150);
            $table->string('actor_role', 16)->default('user');
            $table->string('action', 80);
            $table->string('resource_type', 80);
            $table->string('resource_id', 64);
            $table->string('summary', 300);
            $table->json('changes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
