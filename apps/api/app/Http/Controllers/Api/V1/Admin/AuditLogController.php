<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Read-only: who changed what, and when. */
class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['sometimes', 'integer'],
            'type' => ['sometimes', 'string', 'max:60'],
            'action' => ['sometimes', 'in:created,updated,deleted'],
            'from' => ['sometimes', 'date'],
            'to' => ['sometimes', 'date'],
        ]);

        return response()->json(
            AuditLog::with('user:id,name')
                ->when($data['user_id'] ?? null, fn ($q, $v) => $q->where('user_id', $v))
                ->when($data['type'] ?? null, fn ($q, $v) => $q->where('auditable_type', 'like', "%{$v}"))
                ->when($data['action'] ?? null, fn ($q, $v) => $q->where('action', $v))
                ->when($data['from'] ?? null, fn ($q, $v) => $q->where('created_at', '>=', $v))
                ->when($data['to'] ?? null, fn ($q, $v) => $q->where('created_at', '<', now()->parse($v)->addDay()))
                ->latest('id')
                ->paginate(50)
        );
    }
}
