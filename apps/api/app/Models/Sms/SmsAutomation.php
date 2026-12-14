<?php

namespace App\Models\Sms;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** An automatic SMS sent when something happens on the site. Off until an admin switches it on. */
class SmsAutomation extends Model
{
    use Auditable;

    protected $fillable = ['trigger', 'name', 'type', 'enabled', 'available', 'template_id', 'body', 'delay_minutes', 'config'];

    protected function casts(): array
    {
        return ['enabled' => 'boolean', 'available' => 'boolean', 'config' => 'array'];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(SmsTemplate::class, 'template_id');
    }

    public function logs(): HasMany
    {
        return $this->hasMany(SmsAutomationLog::class, 'automation_id');
    }

    /** The text to send: the approved template, else the automation's own text. */
    public function text(): ?string
    {
        if ($this->template && $this->template->status === 'approved') {
            return $this->template->body;
        }

        return $this->body;
    }
}
