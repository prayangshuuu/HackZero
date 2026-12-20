<?php

namespace App\Providers;

use App\Webhooks\AccountWebhookEvents;
use Illuminate\Support\ServiceProvider;

final class AccountWebhookServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        AccountWebhookEvents::register();
    }
}
