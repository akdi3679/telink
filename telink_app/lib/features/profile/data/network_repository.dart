import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/presentation/providers/auth_providers.dart';

class NetworkStatus {
  final bool following;
  final String connectStatus;
  final String friendStatus;
  final bool blocked;
  const NetworkStatus({
    required this.following,
    required this.connectStatus,
    required this.friendStatus,
    required this.blocked,
  });
  factory NetworkStatus.fromJson(Map<String, dynamic> j) => NetworkStatus(
        following: (j['following'] as bool?) ?? false,
        connectStatus: (j['connectStatus'] as String?) ?? 'none',
        friendStatus: (j['friendStatus'] as String?) ?? 'none',
        blocked: (j['blocked'] as bool?) ?? false,
      );
}

class NetworkCounts {
  final int followers;
  final int connections;
  final int? friends;
  const NetworkCounts({
    required this.followers,
    required this.connections,
    this.friends,
  });
  factory NetworkCounts.fromJson(Map<String, dynamic> j) => NetworkCounts(
        followers: (j['followers'] as num?)?.toInt() ?? 0,
        connections: (j['connections'] as num?)?.toInt() ?? 0,
        friends: (j['friends'] as num?)?.toInt(),
      );
}

class NetworkRepository {
  final Dio _dio;
  NetworkRepository(this._dio);

  Future<NetworkStatus> status(String userId) async {
    final r = await _dio.get('/network/status/$userId');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }

  Future<NetworkCounts> counts(String userId) async {
    final r = await _dio.get('/network/counts/$userId');
    return NetworkCounts.fromJson((r.data as Map).cast<String, dynamic>());
  }

  Future<NetworkStatus> follow(String id) async {
    final r = await _dio.post('/network/follow/$id');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> unfollow(String id) async {
    final r = await _dio.delete('/network/follow/$id');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> requestConnect(String id) async {
    final r = await _dio.post('/network/connect/$id');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> acceptConnect(String id) async {
    final r = await _dio.post('/network/connect/$id/accept');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> removeConnect(String id) async {
    final r = await _dio.delete('/network/connect/$id');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> requestFriend(String id) async {
    final r = await _dio.post('/network/friend/$id');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> acceptFriend(String id) async {
    final r = await _dio.post('/network/friend/$id/accept');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
  Future<NetworkStatus> removeFriend(String id) async {
    final r = await _dio.delete('/network/friend/$id');
    return NetworkStatus.fromJson((r.data as Map).cast<String, dynamic>());
  }
}

final networkRepositoryProvider = Provider<NetworkRepository>((ref) {
  return NetworkRepository(ref.read(dioClientProvider).dio);
});