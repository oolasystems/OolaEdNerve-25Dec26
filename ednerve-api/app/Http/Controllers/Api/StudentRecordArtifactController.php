<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\StudentCertificate;
use App\Models\StudentDocument;
use App\Models\StudentProfile;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StudentRecordArtifactController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function documents(Request $request, int $studentId)
    {
        $student = $this->student($request, $studentId);

        return response()->json([
            'documents' => StudentDocument::where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)->latest()->get(),
        ]);
    }

    public function uploadDocument(Request $request, int $studentId)
    {
        $student = $this->student($request, $studentId);
        $data = $request->validate([
            'document_type' => ['required', Rule::in(['photo', 'transcript', 'transfer_certificate', 'migration_certificate', 'identity_proof', 'other'])],
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
        ]);

        $file = $data['file'];
        $path = $file->store("student-documents/{$student->institution_id}/{$student->id}", 'local');
        try {
            $document = StudentDocument::create([
                'institution_id' => $student->institution_id,
                'student_profile_id' => $student->id,
                'uploaded_by' => $request->user()->id,
                'document_type' => $data['document_type'],
                'original_filename' => Str::limit(basename($file->getClientOriginalName()), 255, ''),
                'storage_path' => $path,
                'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                'file_size_bytes' => $file->getSize(),
                'verification_status' => 'pending',
            ]);
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);
            throw $exception;
        }
        $this->audit->record($request, 'student_document.uploaded', 'student', $student, null, [
            'document_id' => $document->id,
            'student_profile_id' => $student->id,
            'document_type' => $document->document_type,
            'file_size_bytes' => $document->file_size_bytes,
        ], institutionId: $student->institution_id);

        return response()->json(['message' => 'Document uploaded for verification.', 'document' => $document], 201);
    }

    public function verifyDocument(Request $request, int $studentId, int $documentId)
    {
        $student = $this->student($request, $studentId);
        $data = $request->validate([
            'verification_status' => ['required', Rule::in(['verified', 'rejected'])],
            'verification_remarks' => ['nullable', 'string', 'max:2000'],
        ]);
        $document = StudentDocument::where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->findOrFail($documentId);
        abort_if($document->verification_status !== 'pending', 422, 'Only pending documents can be reviewed.');
        $before = $document->only(['verification_status', 'verification_remarks']);
        $document->update([
            ...$data,
            'verified_by' => $request->user()->id,
            'verified_at' => now(),
        ]);
        $this->audit->record($request, 'student_document.reviewed', 'student', $student, $before,
            ['document_id' => $document->id, ...$document->only(['verification_status', 'verification_remarks'])], institutionId: $student->institution_id);

        return response()->json(['message' => 'Document review saved.', 'document' => $document->fresh()]);
    }

    public function deleteDocument(Request $request, int $studentId, int $documentId)
    {
        $student = $this->student($request, $studentId);
        $document = StudentDocument::where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->findOrFail($documentId);
        abort_if($document->verification_status === 'verified', 422, 'Verified records are retained and cannot be deleted.');
        $snapshot = [
            'document_id' => $document->id,
            'document_type' => $document->document_type,
            'verification_status' => $document->verification_status,
        ];
        Storage::disk('local')->delete($document->storage_path);
        $document->delete();
        $this->audit->record($request, 'student_document.deleted', 'student', $student, $snapshot,
            null, institutionId: $student->institution_id);

        return response()->json(['message' => 'Document deleted.']);
    }

    public function downloadDocument(Request $request, int $studentId, int $documentId)
    {
        $student = $this->student($request, $studentId);
        $document = StudentDocument::where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->findOrFail($documentId);
        abort_unless(Storage::disk('local')->exists($document->storage_path), 404, 'Document file is unavailable.');

        return Storage::disk('local')->download($document->storage_path, $document->original_filename);
    }

    public function certificates(Request $request, int $studentId)
    {
        $student = $this->student($request, $studentId);

        return response()->json([
            'certificates' => StudentCertificate::where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)->latest()->get(),
        ]);
    }

    public function issueCertificate(Request $request, int $studentId)
    {
        $student = $this->student($request, $studentId);
        $data = $request->validate([
            'certificate_type' => ['required', Rule::in(['bonafide', 'transcript', 'transfer', 'migration', 'character'])],
            'title' => ['required', 'string', 'max:200'],
            'purpose' => ['nullable', 'string', 'max:2000'],
            'certificate_number' => ['nullable', 'string', 'max:60', Rule::unique('student_certificates', 'certificate_number')->where('institution_id', $student->institution_id)],
            'file' => ['required', 'file', 'mimes:pdf', 'max:10240'],
        ]);
        $path = $data['file']->store("student-certificates/{$student->institution_id}/{$student->id}", 'local');
        try {
            $certificate = StudentCertificate::create([
                'institution_id' => $student->institution_id,
                'student_profile_id' => $student->id,
                'issued_by' => $request->user()->id,
                'certificate_type' => $data['certificate_type'],
                'certificate_number' => $data['certificate_number'] ?? strtoupper($student->institution_id.'-'.Str::ulid()),
                'title' => $data['title'],
                'purpose' => $data['purpose'] ?? null,
                'issued_on' => now()->toDateString(),
                'status' => 'issued',
                'download_path' => $path,
            ]);
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);
            throw $exception;
        }
        $this->audit->record($request, 'student_certificate.issued', 'student', $student, null,
            ['certificate_id' => $certificate->id, ...$certificate->only(['certificate_type', 'certificate_number', 'title', 'purpose'])], institutionId: $student->institution_id);

        return response()->json(['message' => 'Certificate issued.', 'certificate' => $certificate], 201);
    }

    public function revokeCertificate(Request $request, int $studentId, int $certificateId)
    {
        $student = $this->student($request, $studentId);
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:2000']]);
        $certificate = StudentCertificate::where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->findOrFail($certificateId);
        abort_if($certificate->status !== 'issued', 422, 'Only issued certificates can be revoked.');
        $certificate->update([
            'status' => 'revoked',
            'revoked_by' => $request->user()->id,
            'revoked_at' => now(),
            'revocation_reason' => $data['reason'],
        ]);
        $this->audit->record($request, 'student_certificate.revoked', 'student', $student, ['certificate_id' => $certificate->id, 'status' => 'issued'],
            ['status' => 'revoked', 'reason' => $data['reason']], institutionId: $student->institution_id);

        return response()->json(['message' => 'Certificate revoked.', 'certificate' => $certificate->fresh()]);
    }

    public function downloadCertificate(Request $request, int $studentId, int $certificateId)
    {
        $student = $this->student($request, $studentId);
        $certificate = StudentCertificate::where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->where('status', 'issued')->findOrFail($certificateId);
        abort_unless($certificate->download_path && Storage::disk('local')->exists($certificate->download_path), 404, 'Certificate file is unavailable.');

        return Storage::disk('local')->download($certificate->download_path, $certificate->certificate_number.'.pdf');
    }

    public function auditTrail(Request $request, int $studentId)
    {
        $student = $this->student($request, $studentId);

        return response()->json([
            'events' => AuditLog::where('institution_id', $student->institution_id)
                ->whereIn('module', ['student', 'institution'])->where('subject_type', 'StudentProfile')
                ->where('subject_id', $student->id)->with('actor:id,name')->latest()->paginate(50),
        ]);
    }

    private function student(Request $request, int $id): StudentProfile
    {
        return StudentProfile::where('institution_id', $request->user()->institution_id)->findOrFail($id);
    }
}
