<?php

namespace App\Models\Concerns;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;

/**
 * Writes an audit_logs row whenever a signed-in user creates, changes or
 * deletes this model. Public form submissions (no user) are not logged here;
 * the record itself already says when it came in.
 */
trait Auditable
{
    /** Columns never copied into the log. */
    protected static array $auditHidden = ['password', 'remember_token', 'updated_at', 'created_at'];

    public static function bootAuditable(): void
    {
        static::created(fn (Model $m) => static::writeAudit($m, 'created', null, $m->getAttributes()));
        static::updated(function (Model $m) {
            $new = $m->getChanges();
            $old = array_intersect_key($m->getOriginal(), $new);
            static::writeAudit($m, 'updated', $old, $new);
        });
        static::deleted(fn (Model $m) => static::writeAudit($m, 'deleted', $m->getAttributes(), null));
    }

    protected static function writeAudit(Model $model, string $action, ?array $old, ?array $new): void
    {
        $user = auth()->user();
        if (! $user) {
            return;
        }
        $clean = fn (?array $values) => $values === null ? null : array_diff_key($values, array_flip(static::$auditHidden));
        $old = $clean($old);
        $new = $clean($new);
        if ($action === 'updated' && empty($new)) {
            return;
        }

        AuditLog::create([
            'user_id' => $user->getAuthIdentifier(),
            'action' => $action,
            'auditable_type' => $model->getMorphClass(),
            'auditable_id' => $model->getKey(),
            'old_values' => $old,
            'new_values' => $new,
            'ip' => request()?->ip(),
            'user_agent' => substr((string) request()?->userAgent(), 0, 255) ?: null,
        ]);
    }
}
