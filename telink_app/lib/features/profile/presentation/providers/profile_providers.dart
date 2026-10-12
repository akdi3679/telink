import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../auth/data/models/user_model.dart';
import '../../../auth/presentation/providers/auth_providers.dart';
import '../../data/profile_items_repository.dart';
import '../../data/profile_repository.dart';
import '../../data/models/completion.dart';
import '../../data/models/profile_full.dart';

final profileRepositoryProvider = Provider<ProfileRepository>((ref) {
  return ProfileRepository(ref.read(dioClientProvider).dio);
});

final profileItemsRepositoryProvider = Provider<ProfileItemsRepository>((ref) {
  return ProfileItemsRepository(ref.read(dioClientProvider).dio);
});

/// Legacy: GET /users/me — the base user + profile row.
final myProfileProvider = FutureProvider<AuthResult>((ref) async {
  return ref.read(profileRepositoryProvider).getMe();
});

/// Full fiche — GET /profile/me.
final myProfileFullProvider = FutureProvider<ProfileFull>((ref) async {
  return ref.read(profileRepositoryProvider).getFullProfile();
});

/// Completion dashboard — GET /profile/completion.
final myCompletionProvider = FutureProvider<CompletionResult>((ref) async {
  return ref.read(profileItemsRepositoryProvider).getCompletion();
});
