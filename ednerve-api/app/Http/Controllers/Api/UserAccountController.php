<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\File;
use App\Services\AuditService;
use App\Services\FileStorageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class UserAccountController extends Controller
{
    public function __construct(
        private readonly FileStorageService $storage,
        private readonly AuditService $audit
    ) {}

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:12', 'confirmed', 'different:current_password'],
        ]);

        $user = $request->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $user->forceFill(['password' => Hash::make($data['password'])])->save();
        $this->audit->record($request, 'auth.password.changed', 'auth', $user, null, ['user_id' => $user->id], 'User changed their password.', $user->institution_id);

        return response()->json(['message' => 'Password changed successfully.']);
    }

    public function uploadProfilePhoto(Request $request)
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $user = $request->user();

        $stored = $this->storage->upload(
            $request->file('photo'),
            'profile_photo',
            $user->id,
            null, // profile photos are personal (no institution scoping)
            []
        );

        $user->forceFill(['profile_photo' => $stored->path])->save();

        $this->audit->record($request, 'auth.profile_photo.updated', 'auth', $user, null, [
            'file_id' => $stored->id,
            'path' => $stored->path,
        ], 'User updated their profile photo.', $user->institution_id);

        return response()->json([
            'message' => 'Profile photo updated successfully.',
            'profile_photo' => $stored->path,
            'profile_photo_url' => $stored->publicUrl(),
            'file_id' => $stored->id,
        ]);
    }

    public function removeProfilePhoto(Request $request)
    {
        $user = $request->user();
        $oldPath = $user->profile_photo;

        $fileRecord = File::where('collection', 'profile_photo')
            ->where('user_id', $user->id)
            ->where('is_current', true)
            ->first();

        if ($fileRecord) {
            $this->storage->remove($fileRecord->id, $user);
        } elseif ($oldPath && str_starts_with($oldPath, 'profile-photos/' . $user->id . '/')) {
            Storage::disk('public')->delete($oldPath);
        }

        $user->forceFill(['profile_photo' => null])->save();
        $this->audit->record($request, 'auth.profile_photo.removed', 'auth', $user, ['profile_photo' => $oldPath], null, 'User removed their profile photo.', $user->institution_id);

        return response()->json([
            'message' => 'Profile photo removed successfully.',
            'profile_photo' => null,
            'profile_photo_url' => null,
        ]);
    }
}
