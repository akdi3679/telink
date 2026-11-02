/// Repository for every endpoint under /profile/*.
///
/// Two families:
///   - list entities (skills, education, ...) â€” GET/POST/PATCH/DELETE
///   - single entities (medical, earnings, prefs) â€” GET/PUT
///
/// Plus GET /profile/completion for the completion widget.
library;

import 'package:dio/dio.dart';
import 'models/completion.dart';
import 'models/profile_lists.dart';
import 'models/profile_singles.dart';

class ProfileItemsRepository {
  final Dio _dio;
  ProfileItemsRepository(this._dio);

  // ---------------------------------------------------------------------------
  // Completion
  // ---------------------------------------------------------------------------
  Future<CompletionResult> getCompletion() async {
    final res = await _dio.get('/profile/completion');
    return CompletionResult.fromJson(
        (res.data as Map).cast<String, dynamic>());
  }

  // ---------------------------------------------------------------------------
  // List entities
  // ---------------------------------------------------------------------------
  Future<List<Skill>> listSkills() async =>
      _list('/profile/skills', Skill.fromJson);

  Future<Skill> createSkill(Map<String, dynamic> body) async =>
      Skill.fromJson(await _post('/profile/skills', body));

  Future<Skill> updateSkill(String id, Map<String, dynamic> body) async =>
      Skill.fromJson(await _patch('/profile/skills/$id', body));

  Future<void> deleteSkill(String id) => _delete('/profile/skills/$id');

  Future<List<Education>> listEducation() async =>
      _list('/profile/education', Education.fromJson);

  Future<Education> createEducation(Map<String, dynamic> body) async =>
      Education.fromJson(await _post('/profile/education', body));

  Future<Education> updateEducation(String id, Map<String, dynamic> body) async =>
      Education.fromJson(await _patch('/profile/education/$id', body));

  Future<void> deleteEducation(String id) => _delete('/profile/education/$id');

  Future<List<Experience>> listExperiences() async =>
      _list('/profile/experience', Experience.fromJson);

  Future<Experience> createExperience(Map<String, dynamic> body) async =>
      Experience.fromJson(await _post('/profile/experience', body));

  Future<Experience> updateExperience(
          String id, Map<String, dynamic> body) async =>
      Experience.fromJson(await _patch('/profile/experience/$id', body));

  Future<void> deleteExperience(String id) =>
      _delete('/profile/experience/$id');

  Future<List<Hobby>> listHobbies() async =>
      _list('/profile/hobbies', Hobby.fromJson);

  Future<Hobby> createHobby(Map<String, dynamic> body) async =>
      Hobby.fromJson(await _post('/profile/hobbies', body));

  Future<Hobby> updateHobby(String id, Map<String, dynamic> body) async =>
      Hobby.fromJson(await _patch('/profile/hobbies/$id', body));

  Future<void> deleteHobby(String id) => _delete('/profile/hobbies/$id');

  Future<List<Interest>> listInterests() async =>
      _list('/profile/interests', Interest.fromJson);

  Future<Interest> createInterest(Map<String, dynamic> body) async =>
      Interest.fromJson(await _post('/profile/interests', body));

  Future<Interest> updateInterest(String id, Map<String, dynamic> body) async =>
      Interest.fromJson(await _patch('/profile/interests/$id', body));

  Future<void> deleteInterest(String id) => _delete('/profile/interests/$id');

  Future<List<Travel>> listTravels() async =>
      _list('/profile/travels', Travel.fromJson);

  Future<Travel> createTravel(Map<String, dynamic> body) async =>
      Travel.fromJson(await _post('/profile/travels', body));

  Future<Travel> updateTravel(String id, Map<String, dynamic> body) async =>
      Travel.fromJson(await _patch('/profile/travels/$id', body));

  Future<void> deleteTravel(String id) => _delete('/profile/travels/$id');

  Future<List<Formation>> listFormations() async =>
      _list('/profile/formations', Formation.fromJson);

  Future<Formation> createFormation(Map<String, dynamic> body) async =>
      Formation.fromJson(await _post('/profile/formations', body));

  Future<Formation> updateFormation(
          String id, Map<String, dynamic> body) async =>
      Formation.fromJson(await _patch('/profile/formations/$id', body));

  Future<void> deleteFormation(String id) => _delete('/profile/formations/$id');

  Future<List<AssociatedName>> listAssociatedNames() async =>
      _list('/profile/associated-names', AssociatedName.fromJson);

  Future<AssociatedName> createAssociatedName(
          Map<String, dynamic> body) async =>
      AssociatedName.fromJson(await _post('/profile/associated-names', body));

  Future<AssociatedName> updateAssociatedName(
          String id, Map<String, dynamic> body) async =>
      AssociatedName.fromJson(
          await _patch('/profile/associated-names/$id', body));

  Future<void> deleteAssociatedName(String id) =>
      _delete('/profile/associated-names/$id');

  // ---------------------------------------------------------------------------
  // Services
  // ---------------------------------------------------------------------------
  Future<List<UserService>> listServices() async =>
      _list('/profile/services', UserService.fromJson);

  Future<UserService> createService(Map<String, dynamic> body) async =>
      UserService.fromJson(await _post('/profile/services', body));

  Future<UserService> updateService(String id, Map<String, dynamic> body) async =>
      UserService.fromJson(await _patch('/profile/services/$id', body));

  Future<void> deleteService(String id) => _delete('/profile/services/$id');

  // ---------------------------------------------------------------------------
  // Single entities
  // ---------------------------------------------------------------------------
  Future<Medical> getMedical() async {
    final res = await _dio.get('/profile/medical');
    return Medical.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<Medical> upsertMedical(Map<String, dynamic> body) async {
    final res = await _dio.put('/profile/medical', data: body);
    return Medical.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<Earnings> getEarnings() async {
    final res = await _dio.get('/profile/earnings');
    return Earnings.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<Earnings> upsertEarnings(Map<String, dynamic> body) async {
    final res = await _dio.put('/profile/earnings', data: body);
    return Earnings.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<CallSmsPrefs> getCallSms() async {
    final res = await _dio.get('/profile/preferences/call-sms');
    return CallSmsPrefs.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<CallSmsPrefs> upsertCallSms(Map<String, dynamic> body) async {
    final res = await _dio.put('/profile/preferences/call-sms', data: body);
    return CallSmsPrefs.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<PrivacyPrefs> getPrivacy() async {
    final res = await _dio.get('/profile/preferences/privacy');
    return PrivacyPrefs.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<PrivacyPrefs> upsertPrivacy(Map<String, dynamic> body) async {
    final res = await _dio.put('/profile/preferences/privacy', data: body);
    return PrivacyPrefs.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<NotificationPrefs> getNotifications() async {
    final res = await _dio.get('/profile/preferences/notifications');
    return NotificationPrefs.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<NotificationPrefs> upsertNotifications(Map<String, dynamic> body) async {
    final res = await _dio.put('/profile/preferences/notifications', data: body);
    return NotificationPrefs.fromJson(
        (res.data as Map).cast<String, dynamic>());
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  Future<List<T>> _list<T>(
      String path, T Function(Map<String, dynamic>) f) async {
    final res = await _dio.get(path);
    return ((res.data as List?) ?? const [])
        .map((e) => f((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<Map<String, dynamic>> _post(
      String path, Map<String, dynamic> body) async {
    final res = await _dio.post(path, data: body);
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<Map<String, dynamic>> _patch(
      String path, Map<String, dynamic> body) async {
    final res = await _dio.patch(path, data: body);
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<void> _delete(String path) async {
    await _dio.delete(path);
  }

  // ---------------------------------------------------------------------------
  // Products
  // ---------------------------------------------------------------------------
  Future<List<Map<String, dynamic>>> listProducts() async {
    final res = await _dio.get('/profile/products');
    return ((res.data as List?) ?? []).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createProduct(Map<String, dynamic> body) async {
    final res = await _dio.post('/profile/products', data: body);
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<Map<String, dynamic>> updateProduct(String id, Map<String, dynamic> body) async {
    final res = await _dio.patch('/profile/products/$id', data: body);
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<void> deleteProduct(String id) => _delete('/profile/products/$id');
}