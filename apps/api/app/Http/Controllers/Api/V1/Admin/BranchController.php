<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Branches (offices) and the departments inside them. */
class BranchController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Branch::withCount('users')
                ->with(['departments' => fn ($q) => $q->withCount('users')->orderBy('name')])
                ->orderBy('name')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(Branch::create($this->validated($request)), 201);
    }

    public function update(Request $request, Branch $branch): JsonResponse
    {
        $branch->update($this->validated($request, $branch));

        return response()->json($branch);
    }

    public function storeDepartment(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100',
                Rule::unique('departments')->where('branch_id', $branch->id)],
        ]);

        return response()->json($branch->departments()->create($data), 201);
    }

    public function updateDepartment(Request $request, Department $department): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100',
                Rule::unique('departments')->where('branch_id', $department->branch_id)->ignore($department->id)],
        ]);
        $department->update($data);

        return response()->json($department);
    }

    public function destroyDepartment(Department $department): JsonResponse
    {
        // Staff in it keep their account; their department becomes empty.
        $department->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request, ?Branch $branch = null): array
    {
        $required = $branch ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:120'],
            'code' => [$required, 'string', 'max:20', 'regex:/^[A-Z0-9-]+$/', Rule::unique('branches')->ignore($branch?->id)],
            'city' => ['sometimes', 'nullable', 'string', 'max:80'],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}
