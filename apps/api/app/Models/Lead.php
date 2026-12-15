<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A person who used the contact or advertise form. */
class Lead extends Model
{
    public const SOURCES = ['contact', 'advertise'];

    public const ROLES = ['owner', 'agent', 'developer', 'dealer'];

    /** Shared by every kind of lead in the CRM. */
    public const STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'];

    protected $fillable = ['source', 'name', 'phone', 'email', 'role', 'volume', 'message', 'status', 'notes', 'follow_up_at'];

    protected function casts(): array
    {
        return ['follow_up_at' => 'datetime'];
    }
}
