// telink_app/lib/core/security/dpop_client_io.dart
//
// Native DPoP client (Android / iOS / desktop).
//
// Generates an ECDSA P-256 keypair on first use, stores the private
// scalar in flutter_secure_storage (Android Keystore / iOS Keychain
// at rest), and signs every authenticated API request with a proof
// JWT per RFC 9449. Wire format is byte-identical to dpop_client_web.dart.
//
// Uses pointycastle because it produces raw R||S signatures directly
// (JOSE ES256 format) without a DER parsing step, and supports
// RFC 6979 deterministic nonces via HMac(SHA256Digest(), 64).

import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart' as crypto;
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:pointycastle/export.dart' as pc;

const _kPriv = 'dpop.priv.b64';

class DpopClient {
  DpopClient({FlutterSecureStorage? storage})
      : _storage = storage ??
            const FlutterSecureStorage(
              aOptions: AndroidOptions(encryptedSharedPreferences: true),
              iOptions: IOSOptions(
                accessibility: KeychainAccessibility.first_unlock_this_device,
              ),
            );

  final FlutterSecureStorage _storage;

  // Process-lifetime cache. Dies with the process; re-derived on next boot
  // from the stored private scalar.
  static Uint8List? _cachedPrivBytes;
  static Map<String, dynamic>? _cachedPubJwk;
  static Future<void>? _initFuture;

  @visibleForTesting
  static void resetCacheForTesting() {
    _cachedPrivBytes = null;
    _cachedPubJwk = null;
    _initFuture = null;
  }

  Future<void> ensureKey() async {
    if (_cachedPrivBytes != null && _cachedPubJwk != null) return;
    final inflight = _initFuture;
    if (inflight != null) return inflight;
    final f = _doEnsureKey();
    _initFuture = f;
    try {
      await f;
    } finally {
      _initFuture = null;
    }
  }

  Future<void> _doEnsureKey() async {
    if (_cachedPrivBytes != null && _cachedPubJwk != null) return;
    try {
      final privB64 = await _storage.read(key: _kPriv);
      if (privB64 != null && privB64.isNotEmpty) {
        final bytes = _b64uDecode(privB64);
        if (bytes.length == 32) {
          _cachedPrivBytes = bytes;
          _cachedPubJwk = _derivePublicJwk(bytes);
          return;
        }
      }
    } catch (e) {
      debugPrint('[DPoP/io] storage read failed: $e');
    }
    await _generateAndStore();
  }

  Future<void> _generateAndStore() async {
    final priv = _generatePrivateScalar();
    final pubJwk = _derivePublicJwk(priv);
    try {
      await _storage.write(key: _kPriv, value: _b64u(priv));
    } catch (e) {
      debugPrint('[DPoP/io] storage write failed: $e');
    }
    _cachedPrivBytes = priv;
    _cachedPubJwk = pubJwk;
  }

  Future<Map<String, dynamic>?> publicJwk() async {
    await ensureKey();
    return _cachedPubJwk;
  }

  Future<String?> signRequest({
    required String method,
    required String url,
    required String accessToken,
  }) async {
    await ensureKey();
    final priv = _cachedPrivBytes;
    final pub = _cachedPubJwk;
    if (priv == null || pub == null) return null;

    final headerB64 = _b64uString(jsonEncode({
      'typ': 'dpop+jwt',
      'alg': 'ES256',
      'jwk': pub,
    }));

    final ath = _b64u(crypto.sha256.convert(utf8.encode(accessToken)).bytes);

    final payloadB64 = _b64uString(jsonEncode({
      'htm': method,
      'htu': url,
      'iat': DateTime.now().millisecondsSinceEpoch ~/ 1000,
      'jti': _uuidV4(),
      'ath': ath,
    }));

    final signingInput = '$headerB64.$payloadB64';
    final sigRaw =
        _signEcdsa(priv, Uint8List.fromList(utf8.encode(signingInput)));
    final sigB64 = _b64u(sigRaw);
    return '$signingInput.$sigB64';
  }

  // â”€â”€ Crypto internals â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  static final pc.ECDomainParameters _domain =
      pc.ECDomainParameters('secp256r1');

  static Uint8List _generatePrivateScalar() {
    final seed = Uint8List(32);
    final rng = Random.secure();
    for (var i = 0; i < 32; i++) {
      seed[i] = rng.nextInt(256);
    }
    final fortuna = pc.FortunaRandom()..seed(pc.KeyParameter(seed));
    final gen = pc.ECKeyGenerator()
      ..init(pc.ParametersWithRandom(
        pc.ECKeyGeneratorParameters(_domain),
        fortuna,
      ));
    final pair = gen.generateKeyPair();
    final priv = pair.privateKey as pc.ECPrivateKey;
    return _bigIntToBytes32(priv.d!);
  }

  static Map<String, dynamic> _derivePublicJwk(Uint8List privBytes) {
    final d = _bytesToBigInt(privBytes);
    final q = _domain.G * d;
    if (q == null) throw StateError('EC scalar mult failed');
    final x = q.x!.toBigInteger()!;
    final y = q.y!.toBigInteger()!;
    return {
      'kty': 'EC',
      'crv': 'P-256',
      'x': _b64u(_bigIntToBytes32(x)),
      'y': _b64u(_bigIntToBytes32(y)),
    };
  }

  static Uint8List _signEcdsa(Uint8List privBytes, Uint8List message) {
    final d = _bytesToBigInt(privBytes);
    final privKey = pc.ECPrivateKey(d, _domain);
    final signer =
        pc.ECDSASigner(pc.SHA256Digest(), pc.HMac(pc.SHA256Digest(), 64));
    signer.init(true, pc.PrivateKeyParameter<pc.ECPrivateKey>(privKey));
    final sig = signer.generateSignature(message) as pc.ECSignature;
    final out = Uint8List(64);
    out.setRange(0, 32, _bigIntToBytes32(sig.r));
    out.setRange(32, 64, _bigIntToBytes32(sig.s));
    return out;
  }

  // â”€â”€ Small helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  static String _b64u(List<int> bytes) =>
      base64Url.encode(bytes).replaceAll('=', '');

  static String _b64uString(String s) => _b64u(utf8.encode(s));

  static Uint8List _b64uDecode(String s) {
    final padded = s + '=' * ((4 - s.length % 4) % 4);
    return base64Url.decode(padded);
  }

  static BigInt _bytesToBigInt(Uint8List b) {
    var r = BigInt.zero;
    for (final x in b) {
      r = (r << 8) | BigInt.from(x);
    }
    return r;
  }

  static Uint8List _bigIntToBytes32(BigInt n) {
    final out = Uint8List(32);
    var v = n;
    for (var i = 31; i >= 0; i--) {
      out[i] = (v & BigInt.from(0xff)).toInt();
      v = v >> 8;
    }
    return out;
  }

  static String _uuidV4() {
    final rng = Random.secure();
    final b = Uint8List(16);
    for (var i = 0; i < 16; i++) {
      b[i] = rng.nextInt(256);
    }
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    String h(int x) => x.toRadixString(16).padLeft(2, '0');
    return '${h(b[0])}${h(b[1])}${h(b[2])}${h(b[3])}-'
        '${h(b[4])}${h(b[5])}-'
        '${h(b[6])}${h(b[7])}-'
        '${h(b[8])}${h(b[9])}-'
        '${h(b[10])}${h(b[11])}${h(b[12])}${h(b[13])}${h(b[14])}${h(b[15])}';
  }
}
