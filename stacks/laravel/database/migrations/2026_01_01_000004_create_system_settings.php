<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('system_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('app_name', 80)->default('HackZero');
            $table->string('tagline', 160)->default('Hackathon starter kit');
            $table->string('primary_color', 7)->default('#0f172a');
            $table->string('support_email', 254)->default('support@hackzero.local');
            $table->boolean('maintenance_mode')->default(false);
            $table->boolean('allow_demo_access')->default(true);
            $table->boolean('webhooks_enabled')->default(false);
            $table->string('webhook_url', 300)->default('');
            $table->boolean('email_notifications')->default(true);
            $table->boolean('ai_assistant_enabled')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
    }
};
