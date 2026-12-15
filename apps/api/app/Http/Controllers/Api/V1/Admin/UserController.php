<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Admins look up accounts, change a role, or suspend an account. */
class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);
        $f = $request->validate([
            'q' => ['nullable', 'string', 'max:120'],
            'role' => ['nullable', Rule::in(User::ROLES)],
            'status' => ['nullable', Rule::in(User::STATUSES)],
        ]);

        $users = User::query()
            ->select(['id', 'name', 'email', 'phone', 'role', 'status', 'created_at'])
            ->withCount('listings')
            ->when($f['q'] ?? null, function ($q, $term) {
                $like = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $term).'%';
                $q->where(fn ($w) => $w->where('name', 'ilike', $like)->orWhere('email', 'ilike', $like)->orWhere('phone', 'ilike', $like));
            })
            ->when($f['role'] ?? null, fn ($q, $role) => $q->where('role', $role))
            ->when($f['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest()
            ->paginate(25)
            ->withQueryString();

        return response()->json($users);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->authorizeAdmin($request);
        $user = User::findOrFail($id);
        abort_if($user->is($request->user()), 422, 'You cannot change your own role or status.');

        $data = $request->validate([
            'role' => ['sometimes', Rule::in(User::ROLES)],
            'status' => ['sometimes', Rule::in(User::STATUSES)],
        ]);
        $user->update($data);

        // A suspended account is signed out everywhere at once.
        if (($data['status'] ?? null) === 'suspended') {
            $user->tokens()->delete();
        }

        return response()->json(['data' => $user->only(['id', 'name', 'email', 'phone', 'role', 'status'])]);
    }
}
