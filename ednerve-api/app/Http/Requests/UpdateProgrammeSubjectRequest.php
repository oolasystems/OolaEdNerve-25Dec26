<?php

namespace App\Http\Requests;

use App\Models\ProgrammeSubject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProgrammeSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'entry_type' => ['sometimes', 'string', Rule::in(ProgrammeSubject::ENTRY_TYPES)],
            'curriculum_code' => ['sometimes', 'string', 'max:40'],
            'semester' => ['sometimes', 'required', 'integer', 'min:1', 'max:20'],
            'lecture_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'tutorial_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'practical_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'experiential_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'theory_marks' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:99999.99'],
            'practical_marks' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:99999.99'],
            'oral_marks' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:99999.99'],
            'duration_weeks' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:999.9'],
            'requirement_type' => ['sometimes', Rule::in(['core', 'elective'])],
            'position' => ['sometimes', 'integer', 'min:0', 'max:255'],
            'credit_override' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:99.9'],
            'teaching_hours' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:65535'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ];
    }
}
