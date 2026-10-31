import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/data/models/role.dart';
import '../../auth/presentation/providers/auth_providers.dart';

class RolesData {
  final List<RoleOption> catalog;
  final List<String> current;
  final bool locked;
  const RolesData({
    required this.catalog,
    required this.current,
    required this.locked,
  });

  factory RolesData.fromJson(Map<String, dynamic> j) => RolesData(
        catalog: ((j['catalog'] as List?) ?? [])
            .map((e) {
              final m = (e as Map).cast<String, dynamic>();
              return RoleOption(
                m['key'] as String,
                m['label'] as String,
                m['category'] as String,
              );
            })
            .toList(),
        current: ((j['current'] as List?) ?? []).cast<String>(),
        locked: (j['locked'] as bool?) ?? false,
      );
}

class RolesRepository {
  final Dio _dio;
  RolesRepository(this._dio);

  Future<RolesData> get() async {
    final res = await _dio.get('/profile/roles');
    return RolesData.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<RolesData> set(List<String> roles) async {
    final res = await _dio.patch('/profile/roles', data: {'roles': roles});
    return RolesData.fromJson((res.data as Map).cast<String, dynamic>());
  }
}

final rolesRepositoryProvider = Provider<RolesRepository>((ref) {
  return RolesRepository(ref.read(dioClientProvider).dio);
});