import 'dart:math';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorage {
  static const _kAccess = 'access_token';
  static const _kRefresh = 'refresh_token';
  static const _kDeviceId = 'device_id';

  final FlutterSecureStorage _s = const FlutterSecureStorage();

  Future<void> saveTokens(String access, String refresh) async {
    await _s.write(key: _kAccess, value: access);
    await _s.write(key: _kRefresh, value: refresh);
  }

  Future<String?> readAccessToken() => _s.read(key: _kAccess);
  Future<String?> readRefreshToken() => _s.read(key: _kRefresh);

Future<String> getOrCreateDeviceId() async {
    final existing = await _s.read(key: _kDeviceId);
    if (existing != null && existing.isNotEmpty) return existing;
    final id = _generateDeviceId();
    await _s.write(key: _kDeviceId, value: id);
    return id;
  }

  String _generateDeviceId() {
    // 32 hex chars = 16 random bytes. Backend accepts 1-128 chars,
    // no control chars. Persisted once, never rotated.
    final r = Random.secure();
    final bytes = List<int>.generate(16, (_) => r.nextInt(256));
    return bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  }

  Future<void> clear() async {
    await _s.delete(key: _kAccess);
    await _s.delete(key: _kRefresh);
  }
}