<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Sms\Automations;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Email and password sign-in with Sanctum tokens. Phone OTP is planned for a later release. */
class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'regex:/^(\+?880|0)1[3-9]\d{8}$/'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'role' => ['nullable', Rule::in(User::SELF_SERVICE_ROLES)],
            'sms_consent' => ['sometimes', 'boolean'],
        ]);

        $consent = (bool) ($data['sms_consent'] ?? false);
        unset($data['sms_consent']);
        $user = User::create([...$data, 'role' => $data['role'] ?? User::ROLE_BUYER]);
        if ($user->phone) {
            app(Automations::class)->fire($user->role === User::ROLE_AGENT ? 'agent.registered' : 'user.registered', $user, [
                'phone' => $user->phone, 'name' => $user->name, 'email' => $user->email, 'consent' => $consent, 'ip' => $request->ip(),
                'contact_fields' => ['category' => match ($user->role) {
                    User::ROLE_AGENT => 'agent', User::ROLE_SELLER => 'property_owner', default => 'customer',
                }],
            ]);
        }

        return response()->json([
            'user' => new UserResource($user),
            'token' => $user->createToken($request->userAgent() ?: 'api')->plainTextToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'These credentials do not match our records.']);
        }

        if ($user->status !== 'active') {
            throw ValidationException::withMessages(['email' => 'This account is suspended.']);
        }

        return response()->json([
            'user' => new UserResource($user),
            'token' => $user->createToken($request->userAgent() ?: 'api')->plainTextToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    /** The user changes their own name, phone, or role (buyer, seller, agent; never admin). */
    public function updateMe(Request $request): UserResource
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'regex:/^(\+?880|0)1[3-9]\d{8}$/'],
            'role' => [Rule::prohibitedIf($user->isAdmin()), 'sometimes', Rule::in(User::SELF_SERVICE_ROLES)],
        ]);
        $user->update($data);

        return new UserResource($user);
    }

    /** Changing the password signs out every other device. */
    public function updatePassword(Request $request): JsonResponse
    {
        $request->validate([
            'current_password' => ['required', 'string', 'current_password:sanctum'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ]);

        $user = $request->user();
        $user->update(['password' => $request->input('password')]);
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Password changed.']);
    }
}
