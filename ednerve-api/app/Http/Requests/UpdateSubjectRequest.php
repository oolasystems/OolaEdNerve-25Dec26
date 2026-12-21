<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $institutionId = $this->user()->institution_id;

        return [
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:50',
                Rule::unique('subjects', 'code')
                    ->where('institution_id', $institutionId)
                    ->ignore((int) $this->route('subject')),
            ],
            'name' => ['sometimes', 'required', 'string', 'max:200'],
            'credits' => ['sometimes', 'numeric', 'min:0', 'max:99.9'],
            'subject_type' => ['sometimes', Rule::in(['theory', 'practical'])],
            'academic_unit_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('academic_units', 'id')->where('institution_id', $institutionId),
            ],
            'subject_category_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('subject_categories', 'id')->where('institution_id', $institutionId),
            ],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ];
    }
}
