<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

final class EmailSignInCode extends Notification
{
    public function __construct(public readonly string $code) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your sign-in code')
            ->line('Your sign-in code is '.$this->code.'.')
            ->line('It works once, for 10 minutes, in the browser that requested it.')
            ->line('If you did not request a code, you can ignore this email.');
    }
}
