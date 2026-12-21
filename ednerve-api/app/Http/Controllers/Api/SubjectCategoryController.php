<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Models\SubjectCategory;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubjectCategoryController extends Controller
{
    use RequiresAccountType;

    public function __construct(private readonly AuditService $audit) {}

    public function index(Request $request)
    {
        $query = SubjectCategory::where('institution_id', $request->user()->institution_id)
            ->withCount('subjects')
            ->orderBy('code');

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        return response()->json(['categories' => $query->get()]);
    }

    public function store(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('subject_categories', 'code')->where('institution_id', $institutionId)],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $category = SubjectCategory::create([
            ...$validated,
            'institution_id' => $institutionId,
            'status' => $validated['status'] ?? 'active',
        ]);

        $this->audit->record(
            $request,
            event: 'subject_category.created',
            module: 'institution',
            subject: $category,
            newValues: $category->toArray(),
            institutionId: $institutionId,
        );

        return response()->json(['message' => 'Subject category created.', 'category' => $category], 201);
    }

    public function update(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $category = SubjectCategory::where('institution_id', $institutionId)->findOrFail($id);

        $validated = $request->validate([
            'code' => ['sometimes', 'required', 'string', 'max:30', Rule::unique('subject_categories', 'code')->where('institution_id', $institutionId)->ignore($category->id)],
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $before = $category->toArray();
        $category->fill($validated)->save();

        $this->audit->record(
            $request,
            event: 'subject_category.updated',
            module: 'institution',
            subject: $category,
            oldValues: $before,
            newValues: $category->fresh()->toArray(),
            institutionId: $institutionId,
        );

        return response()->json(['message' => 'Subject category updated.', 'category' => $category->fresh()]);
    }

    public function destroy(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $category = SubjectCategory::where('institution_id', $institutionId)->findOrFail($id);

        abort_if(
            $category->subjects()->exists(),
            409,
            'This category is assigned to subjects. Reassign those subjects before removing it.'
        );

        $before = $category->toArray();
        $category->delete();

        $this->audit->record(
            $request,
            event: 'subject_category.deleted',
            module: 'institution',
            subject: null,
            oldValues: $before,
            newValues: ['id' => $id],
            institutionId: $institutionId,
        );

        return response()->json(['message' => 'Subject category removed.']);
    }
}
