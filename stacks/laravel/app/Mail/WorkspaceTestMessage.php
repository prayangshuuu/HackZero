<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class WorkspaceTestMessage extends Mailable
{
    public function __construct(private readonly string $sender, private readonly string $messageText) {}

    public function envelope(): Envelope
    {
        return new Envelope(from: $this->sender, subject: 'HackZero workspace test');
    }

    public function content(): Content
    {
        return new Content(text: 'mail.workspace-test', with: ['messageText' => $this->messageText]);
    }
}
