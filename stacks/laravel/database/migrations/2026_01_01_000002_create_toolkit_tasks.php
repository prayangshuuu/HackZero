<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('toolkit_tasks', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->index()->constrained()->cascadeOnDelete();
            $table->string('title', 120);
            $table->boolean('done')->default(false);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('toolkit_tasks');
    }
};
