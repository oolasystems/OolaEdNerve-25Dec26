<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class UserAccountController extends Controller
{
    public function changePassword(Request $request, AuditService $audit)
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
        $audit->record($request, 'auth.password.changed', 'auth', $user, null, ['user_id' => $user->id], 'User changed their password.', $user->institution_id);

        return response()->json(['message' => 'Password changed successfully.']);
    }

    public function uploadProfilePhoto(Request $request, AuditService $audit)
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $user = $request->user();
        $oldPath = $user->profile_photo;
        $path = $request->file('photo')->store('profile-photos/' . $user->id, 'public');

        $user->forceFill(['profile_photo' => $path])->save();

        if ($oldPath && str_starts_with($oldPath, 'profile-photos/' . $user->id . '/')) {
            Storage::disk('public')->delete($oldPath);
        }

        $audit->record($request, 'auth.profile_photo.updated', 'auth', $user, null, ['profile_photo' => $path], 'User updated their profile photo.', $user->institution_id);

        return response()->json([
            'message' => 'Profile photo updated successfully.',
            'profile_photo' => $path,
            'profile_photo_url' => Storage::disk('public')->url($path),
        ]);
    }

    public function removeProfilePhoto(Request $request, AuditService $audit)
    {
        $user = $request->user();
        $oldPath = $user->profile_photo;

        if ($oldPath && str_starts_with($oldPath, 'profile-photos/' . $user->id . '/')) {
            Storage::disk('public')->delete($oldPath);
        }

        $user->forceFill(['profile_photo' => null])->save();
        $audit->record($request, 'auth.profile_photo.removed', 'auth', $user, ['profile_photo' => $oldPath], null, 'User removed their profile photo.', $user->institution_id);

        return response()->json(['message' => 'Profile photo removed successfully.', 'profile_photo' => null, 'profile_photo_url' => null]);
    }
}
