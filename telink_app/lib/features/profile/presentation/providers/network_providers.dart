import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/network_repository.dart';

final networkStatusProvider =
    FutureProvider.family<NetworkStatus, String>((ref, userId) {
  return ref.read(networkRepositoryProvider).status(userId);
});

final networkCountsProvider =
    FutureProvider.family<NetworkCounts, String>((ref, userId) {
  return ref.read(networkRepositoryProvider).counts(userId);
});