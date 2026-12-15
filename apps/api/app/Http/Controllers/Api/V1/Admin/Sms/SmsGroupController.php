<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsContactGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Contact groups (custom lists such as "Bashundhara flat buyers"). */
class SmsGroupController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(SmsContactGroup::visibleTo($request->user())->withCount('contacts')->orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120'], 'description' => ['nullable', 'string', 'max:500']]);
        $user = $request->user();
        $group = SmsContactGroup::create($data + [
            'branch_id' => $user->hasPermission('sms.all-branches') ? null : $user->branch_id,
            'created_by' => $user->id,
        ]);

        return response()->json($group->loadCount('contacts'), 201);
    }

    public function update(Request $request, SmsContactGroup $group): JsonResponse
    {
        $this->authorizeGroup($request, $group);
        $group->update($request->validate(['name' => ['sometimes', 'string', 'max:120'], 'description' => ['nullable', 'string', 'max:500']]));

        return response()->json($group->loadCount('contacts'));
    }

    public function destroy(Request $request, SmsContactGroup $group): JsonResponse
    {
        $this->authorizeGroup($request, $group);
        $group->delete(); // the contacts stay

        return response()->json(null, 204);
    }

    /** Add or remove members: by contact ids, or everyone matching the current contact filters. */
    public function members(Request $request, SmsContactGroup $group): JsonResponse
    {
        $this->authorizeGroup($request, $group);
        $data = $request->validate([
            'action' => ['required', 'in:add,remove'],
            'contact_ids' => ['required', 'array', 'max:5000'],
            'contact_ids.*' => ['integer'],
        ]);
        $ids = SmsContact::visibleTo($request->user())->whereIn('id', $data['contact_ids'])->pluck('id');
        if ($data['action'] === 'add') {
            $group->contacts()->syncWithoutDetaching($ids->mapWithKeys(fn ($id) => [$id => ['created_at' => now()]])->all());
        } else {
            $group->contacts()->detach($ids);
        }

        return response()->json($group->loadCount('contacts'));
    }

    private function authorizeGroup(Request $request, SmsContactGroup $group): void
    {
        abort_unless(SmsContactGroup::visibleTo($request->user())->whereKey($group->id)->exists(), 404);
    }
}
