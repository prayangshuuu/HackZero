<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportTicket extends Model
{
    protected $fillable = [
        'subject',
        'description',
        'status',
        'priority',
        'requester_id',
        'requester_name',
        'assigned_to_id',
        'assigned_to_name',
        'staff_notes',
    ];

    /** @return BelongsTo<User, $this> */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    /** @return array<string, mixed> */
    public function toPayload(): array
    {
        return [
            'id' => (string) $this->id,
            'subject' => (string) $this->subject,
            'description' => (string) $this->description,
            'status' => (string) $this->status,
            'priority' => (string) $this->priority,
            'requesterId' => (string) $this->requester_id,
            'requesterName' => (string) $this->requester_name,
            'assignedToId' => $this->assigned_to_id,
            'assignedToName' => $this->assigned_to_name,
            'staffNotes' => (string) $this->staff_notes,
            'createdAt' => ($this->created_at ?? now())->utc()->format('Y-m-d\TH:i:s\Z'),
            'updatedAt' => ($this->updated_at ?? now())->utc()->format('Y-m-d\TH:i:s\Z'),
        ];
    }
}
