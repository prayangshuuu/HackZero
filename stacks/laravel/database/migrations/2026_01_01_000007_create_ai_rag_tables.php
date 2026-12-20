<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_configs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('owner_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('api_url', 300)->default('');
            $table->string('api_key', 256)->default('');
            $table->string('model', 120)->default('local-rag');
            $table->text('system_prompt');
            $table->float('temperature')->default(0.2);
            $table->unsignedInteger('max_tokens')->default(400);
            $table->unsignedInteger('top_k')->default(3);
            $table->timestamps();
        });

        Schema::create('ai_documents', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 160);
            $table->string('source', 160)->default('manual');
            $table->text('content');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_documents');
        Schema::dropIfExists('ai_configs');
    }
};
