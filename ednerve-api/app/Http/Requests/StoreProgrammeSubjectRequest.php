<?php

namespace App\Http\Requests;

use App\Models\ProgrammeSubject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProgrammeSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $institutionId = $this->user()->institution_id;

        return [
            'programme_id' => ['required', 'integer', Rule::exists('programmes', 'id')->where('institution_id', $institutionId)],
            'subject_id' => [
                'required', 'integer',
                Rule::exists('subjects', 'id')->where('institution_id', $institutionId),
                Rule::unique('programme_subjects', 'subject_id')->where(fn ($query) => $query
                    ->where('institution_id', $institutionId)
                    ->where('programme_id', $this->input('programme_id'))
                    ->where('entry_type', $this->input('entry_type', 'regular'))
                    ->where('curriculum_code', $this->input('curriculum_code', 'DEFAULT'))),
            ],
            'semester' => ['required', 'integer', 'min:1', 'max:20'],
            'entry_type' => ['sometimes', 'string', Rule::in(ProgrammeSubject::ENTRY_TYPES)],
            'curriculum_code' => ['sometimes', 'string', 'max:40'],
            'lecture_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'tutorial_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'practical_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'experiential_hours' => ['sometimes', 'integer', 'min:0', 'max:80'],
            'theory_marks' => ['nullable', 'numeric', 'min:0', 'max:99999.99'],
            'practical_marks' => ['nullable', 'numeric', 'min:0', 'max:99999.99'],
            'oral_marks' => ['nullable', 'numeric', 'min:0', 'max:99999.99'],
            'duration_weeks' => ['nullable', 'numeric', 'min:0', 'max:999.9'],
            'requirement_type' => ['sometimes', Rule::in(['core', 'elective'])],
            'position' => ['sometimes', 'integer', 'min:0', 'max:255'],
            'credit_override' => ['nullable', 'numeric', 'min:0', 'max:99.9'],
            'teaching_hours' => ['nullable', 'integer', 'min:0', 'max:65535'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ];
    }
}
