<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = NotificationTemplate::query()
            ->where('institution_id', $user->institution_id)
            ->orderBy('category')
            ->orderBy('key');

        if ($request->filled('category')) {
            $query->where('category', $request->string('category')->toString());
        }
        if ($request->filled('q')) {
            $q = $request->string('q')->toString();
            $query->where(function ($sub) use ($q) {
                $sub->where('key', 'like', '%' . $q . '%')
                    ->orWhere('name', 'like', '%' . $q . '%');
            });
        }

        $perPage = min((int) $request->integer('per_page', 25), 100);
        $templates = $query->paginate($perPage);

        return response()->json([
            'data' => $templates->items(),
            'meta' => [
                'current_page' => $templates->currentPage(),
                'last_page' => $templates->lastPage(),
                'per_page' => $templates->perPage(),
                'total' => $templates->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'key' => ['required', 'string', 'max:120', 'unique:notification_templates,key,NULL,id,institution_id,'.$user->institution_id],
            'name' => ['required', 'string', 'max:191'],
            'category' => ['required', 'string', 'max:60'],
            'channel' => ['required', 'string', 'in:in_app,email,both'],
            'subject' => ['nullable', 'string', 'max:255'],
            'title' => ['nullable', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $template = NotificationTemplate::create([
            'institution_id' => $user->institution_id,
            'key' => $validated['key'],
            'name' => $validated['name'],
            'category' => $validated['category'],
            'channel' => $validated['channel'],
            'subject' => $validated['subject'] ?? null,
            'title' => $validated['title'] ?? null,
            'body' => $validated['body'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $user->id,
            'updated_by' => $user->id,
        ]);

        return response()->json(['data' => $template], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $template = NotificationTemplate::query()
            ->where('institution_id', $user->institution_id)
            ->findOrFail($id);

        $validated = $request->validate([
            'key' => ['sometimes', 'string', 'max:120', 'unique:notification_templates,key,'.$id.',id,institution_id,'.$user->institution_id],
            'name' => ['sometimes', 'string', 'max:191'],
            'category' => ['sometimes', 'string', 'max:60'],
            'channel' => ['sometimes', 'string', 'in:in_app,email,both'],
            'subject' => ['nullable', 'string', 'max:255'],
            'title' => ['nullable', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $template->fill($validated);
        $template->updated_by = $user->id;
        $template->save();

        return response()->json(['data' => $template]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $template = NotificationTemplate::query()
            ->where('institution_id', $user->institution_id)
            ->findOrFail($id);
        $template->delete();

        return response()->json(['message' => 'Template deleted.']);
    }
}
