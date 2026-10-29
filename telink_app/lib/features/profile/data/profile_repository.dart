import 'package:dio/dio.dart';
import '../../auth/data/models/user_model.dart';
import 'models/profile_full.dart';

class ProfileRepository {
  final Dio _dio;
  ProfileRepository(this._dio);

  /// Legacy: GET /users/me — only the base user + profile row.
  Future<AuthResult> getMe() async {
    final res = await _dio.get('/users/me');
    final data = (res.data as Map).cast<String, dynamic>();
    return AuthResult(
      user: User.fromJson((data['user'] as Map).cast<String, dynamic>()),
      profile: data['profile'] == null
          ? null
          : Profile.fromJson((data['profile'] as Map).cast<String, dynamic>()),
    );
  }

  /// Full fiche: GET /profile/me — everything the completion UI needs.
  Future<ProfileFull> getFullProfile() async {
    final res = await _dio.get('/profile/me');
    return ProfileFull.fromJson((res.data as Map).cast<String, dynamic>());
  }

  /// PATCH /users/me — base profile fields (name, headline, bio, work,
  /// photoPreset, bannerPreset, timeOfWeek, dateOfBirth, address, lat, lng).
  Future<bool> checkUsernameAvailable(String name) async {
    try {
      final res = await _dio.get(
        '/users/username/${Uri.encodeComponent(name)}/available',
      );
      return (res.data as Map)['available'] as bool? ?? false;
    } catch (_) {
      return false;
    }
  }
  Future<Profile> update(Map<String, dynamic> patch) async {
    final res = await _dio.patch('/users/me', data: patch);
    final data = (res.data as Map).cast<String, dynamic>();
    return Profile.fromJson((data['profile'] as Map).cast<String, dynamic>());
  }
}