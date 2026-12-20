<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    protected $fillable = [
        'actor_id',
        'actor_name',
        'actor_role',
        'action',
        'resource_type',
        'resource_id',
        'summary',
        'changes',
    ];

    protected function casts(): array
    {
        return [
            'changes' => 'array',
        ];
    }

    /** @return array<string, mixed> */
    public function toPayload(): array
    {
        return [
            'id' => (string) $this->id,
            'actorId' => (string) $this->actor_id,
            'actorName' => (string) $this->actor_name,
            'actorRole' => $this->actor_role === 'admin' ? 'admin' : 'user',
            'action' => (string) $this->action,
            'resourceType' => (string) $this->resource_type,
            'resourceId' => (string) $this->resource_id,
            'summary' => (string) $this->summary,
            'changes' => is_array($this->changes) ? $this->changes : [],
            'createdAt' => ($this->created_at ?? now())->utc()->format('Y-m-d\TH:i:s\Z'),
        ];
    }
}
