import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../env/env.dart';
import '../security/cert_pinning.dart';
import '../security/dpop_client.dart';
import '../storage/secure_storage.dart';

bool _skipDpop(String path) {
  return path.startsWith('/auth/dpop') ||
      path.startsWith('/oidc/') ||
      path.startsWith('/auth/signup') ||
      path == '/auth/login' ||
      path == '/auth/refresh';
}

bool _isAuthEndpoint(String path) {
  return path == '/auth/login' ||
      path == '/auth/refresh' ||
      path.startsWith('/auth/signup') ||
      path.startsWith('/auth/dpop') ||
      path.startsWith('/oidc/');
}

class DioClient {
  final Dio dio;
  final SecureStorage storage;
  Future<bool>? _refreshFuture;

  // DPoP registration: once we've registered for a given access token,
  // we skip re-registering on every request. A fresh login issues a new
  // token, so the check naturally fails and we register again.
  String? _dpopRegToken;
  Future<void>? _dpopRegFuture;

  DioClient(this.storage)
      : dio = Dio(
          BaseOptions(
            baseUrl: Env.apiUrl,
            connectTimeout: const Duration(seconds: 30),
            receiveTimeout: const Duration(seconds: 30),
            contentType: 'application/json',
          ),
        ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {

          // Device ID header — sent on every request so the backend can
          // bind sessions, signup flows, and sensitive operations to this
          // device. Best-effort: if secure storage fails we proceed
          // without it (device-hard-gated signup endpoints will then
          // return 403, which is the correct failure mode).
          try {
            options.headers['x-device-id'] = await storage.getOrCreateDeviceId();
          } catch (e) {
            debugPrint('[Dio] device id read failed: $e');
          }
          if (options.headers.containsKey('Authorization')) {
            handler.next(options);
            return;
          }

          String? token;
          try {
            token = await storage.readAccessToken();
          } catch (e) {
            debugPrint('[Dio] secure storage read failed: $e');
            token = null;
          }

          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';

            final path = options.uri.path;
            if (!_skipDpop(path)) {
              // Register the DPoP key for this session once, then reuse.
              // Needed before signing: with DPOP_ENFORCED=true the server
              // rejects any proof whose JWK doesn't match the session's
              // registered key.
              await _ensureDpopRegistered(token);
              try {
                final proof = await DpopClient().signRequest(
                  method: options.method,
                  url: path,
                  accessToken: token,
                );
                if (proof != null) {
                  options.headers['DPoP'] = proof;
                }
              } catch (e) {
                debugPrint('[DPoP] signing failed: $e');
              }
            }
          }
          handler.next(options);
        },
        onError: (error, handler) async {
          final response = error.response;
          final status = response?.statusCode;
          final path = error.requestOptions.uri.path;
          final alreadyRetried =
              error.requestOptions.extra['_auth_retried'] == true;

          if (status == 401 &&
              !alreadyRetried &&
              !_isAuthEndpoint(path)) {
            final refreshed = await _refreshOnce();
            if (refreshed) {
              try {
                final retried = await _retryWithFreshToken(error.requestOptions);
                return handler.resolve(retried);
              } catch (e) {
                debugPrint('[Auth] retry after refresh failed: $e');
              }
            }
          }

          handler.next(error);
        },
      ),
    );

    final pinning = CertPinning.build();
    if (pinning != null) {
      dio.interceptors.add(pinning);
    }
  }

  // ── DPoP registration ────────────────────────────────

  Future<void> _ensureDpopRegistered(String token) {
    if (_dpopRegToken == token) return Future<void>.value();
    final inflight = _dpopRegFuture;
    if (inflight != null) return inflight;
    final f = _doRegister(token).whenComplete(() {
      _dpopRegFuture = null;
    });
    _dpopRegFuture = f;
    return f;
  }

  Future<void> _doRegister(String token) async {
    try {
      final jwk = await DpopClient().publicJwk();
      if (jwk == null) return;
      final bare = Dio(
        BaseOptions(
          baseUrl: Env.apiUrl,
          connectTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 10),
          contentType: 'application/json',
        ),
      );
      await bare.post(
        '/auth/dpop/register',
        data: {'publicKey': jwk},
        options: Options(headers: {'Authorization': 'Bearer $token'}),
      );
      _dpopRegToken = token;
      debugPrint('[DPoP] key registered for current session');
    } catch (e) {
      // Registration failed. Leave _dpopRegToken unset so the next
      // request retries. Signing still emits a proof; with
      // DPOP_ENFORCED=false the server skips verification.
      debugPrint('[DPoP] registration failed: $e');
    }
  }

  // ── Refresh & retry ──────────────────────────────────

  Future<bool> _refreshOnce() {
    final inFlight = _refreshFuture;
    if (inFlight != null) return inFlight;

    final future = _doRefresh().whenComplete(() {
      _refreshFuture = null;
    });
    _refreshFuture = future;
    return future;
  }

  Future<bool> _doRefresh() async {
    String? rt;
    try {
      rt = await storage.readRefreshToken();
    } catch (e) {
      debugPrint('[Auth] refresh token read failed: $e');
      return false;
    }
    if (rt == null || rt.isEmpty) return false;

    final bare = Dio(
      BaseOptions(
        baseUrl: Env.apiUrl,
        connectTimeout: const Duration(seconds: 30),
        receiveTimeout: const Duration(seconds: 30),
        contentType: 'application/json',
      ),
    );

    try {
      final res = await bare.post(
        '/auth/refresh',
        data: {'refreshToken': rt},
      );
      final data = (res.data as Map).cast<String, dynamic>();
      try {
        await storage.saveTokens(
          data['accessToken'] as String,
          data['refreshToken'] as String,
        );
      } catch (e) {
        debugPrint('[Auth] saving refreshed tokens failed: $e');
      }
      debugPrint('[Auth] token refreshed');
      return true;
    } on DioException catch (e) {
      final code = e.response?.statusCode;
      debugPrint('[Auth] refresh failed ($code): ${e.message}');
      if (code == 401 || code == 403) {
        try {
          await storage.clear();
        } catch (_) {}
      }
      return false;
    } catch (e) {
      debugPrint('[Auth] refresh failed: $e');
      try {
        await storage.clear();
      } catch (_) {}
      return false;
    }
  }

  Future<Response<dynamic>> _retryWithFreshToken(RequestOptions original) async {
    String? newToken;
    try {
      newToken = await storage.readAccessToken();
    } catch (e) {
      debugPrint('[Dio] secure storage read failed on retry: $e');
      throw StateError('no token after refresh');
    }
    if (newToken == null || newToken.isEmpty) {
      throw StateError('no token after refresh');
    }

    original.extra['_auth_retried'] = true;
    original.headers['Authorization'] = 'Bearer $newToken';

    final path = original.uri.path;
    if (!_skipDpop(path)) {
      await _ensureDpopRegistered(newToken);
      try {
        final proof = await DpopClient().signRequest(
          method: original.method,
          url: path,
          accessToken: newToken,
        );
        if (proof != null) {
          original.headers['DPoP'] = proof;
        }
      } catch (e) {
        debugPrint('[DPoP] re-sign failed: $e');
      }
    }

    return dio.fetch(original);
  }
}