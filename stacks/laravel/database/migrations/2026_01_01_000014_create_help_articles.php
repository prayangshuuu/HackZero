<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('help_articles', function (Blueprint $table): void {
            $table->id();
            $table->string('title', 160);
            $table->string('category', 80);
            $table->text('body');
            $table->boolean('published')->default(false);
            $table->timestamps();
            $table->index(['published', 'category', 'title'], 'help_article_public_listing');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('help_articles');
    }
};
