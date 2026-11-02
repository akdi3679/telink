// telink_app/test/dpop_client_io_test.dart
//
// Verifies the native DPoP client produces RFC 9449-conformant proofs
// that a third party can verify using only the embedded public JWK.

import 'dart:convert';
import 'dart:typed_data';

import 'package:crypto/crypto.dart' as crypto;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pointycastle/export.dart' as pc;

import 'package:telink_app/core/security/dpop_client_io.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    FlutterSecureStorage.setMockInitialValues(<String, String>{});
    DpopClient.resetCacheForTesting();
  });

  test('ensureKey + publicJwk returns an EC P-256 JWK', () async {
    final client = DpopClient();
    await client.ensureKey();
    final jwk = await client.publicJwk();

    expect(jwk, isNotNull);
    expect(jwk!['kty'], 'EC');
    expect(jwk['crv'], 'P-256');
    expect(jwk['x'], isA<String>());
    expect(jwk['y'], isA<String>());
    expect(jwk['d'], isNull, reason: 'private component must never leak');

    expect(_b64uDecode(jwk['x'] as String).length, 32);
    expect(_b64uDecode(jwk['y'] as String).length, 32);
  });

  test('signRequest builds a valid RFC 9449 proof', () async {
    final client = DpopClient();
    await client.ensureKey();
    final jwk = (await client.publicJwk())!;

    const accessToken = 'abc.def.ghi';
    final proof = await client.signRequest(
      method: 'POST',
      url: '/profile/me',
      accessToken: accessToken,
    );
    expect(proof, isNotNull);

    final parts = proof!.split('.');
    expect(parts, hasLength(3));

    final header =
        jsonDecode(utf8.decode(_b64uDecode(parts[0]))) as Map<String, dynamic>;
    expect(header['typ'], 'dpop+jwt');
    expect(header['alg'], 'ES256');
    expect(header['jwk'], isA<Map>());

    final payload =
        jsonDecode(utf8.decode(_b64uDecode(parts[1]))) as Map<String, dynamic>;
    expect(payload['htm'], 'POST');
    expect(payload['htu'], '/profile/me');
    expect(payload['iat'], isA<int>());
    expect(payload['jti'], isA<String>());
    expect((payload['jti'] as String).split('-').length, 5,
        reason: 'jti must be a UUIDv4');
    expect(
      payload['ath'],
      _b64u(crypto.sha256.convert(utf8.encode(accessToken)).bytes),
    );

    // Verify the signature with the embedded JWK, using only public inputs.
    final x = _bytesToBigInt(_b64uDecode(jwk['x'] as String));
    final y = _bytesToBigInt(_b64uDecode(jwk['y'] as String));
    final sig = _b64uDecode(parts[2]);
    expect(sig, hasLength(64), reason: 'ES256 = raw R||S, 64 bytes');

    final domain = pc.ECDomainParameters('secp256r1');
    final point = domain.curve.createPoint(x, y);
    final pubKey = pc.ECPublicKey(point, domain);
    final signer = pc.ECDSASigner(pc.SHA256Digest(), null);
    signer.init(false, pc.PublicKeyParameter<pc.ECPublicKey>(pubKey));

    final r = _bytesToBigInt(sig.sublist(0, 32));
    final s = _bytesToBigInt(sig.sublist(32, 64));
    final message = Uint8List.fromList(utf8.encode('${parts[0]}.${parts[1]}'));

    expect(
      signer.verifySignature(message, pc.ECSignature(r, s)),
      isTrue,
      reason: 'signature must verify with the embedded public JWK',
    );
  });

  test('signRequest produces a fresh jti on each call', () async {
    final client = DpopClient();
    await client.ensureKey();

    final a = await client.signRequest(
      method: 'GET',
      url: '/x',
      accessToken: 't1',
    );
    final b = await client.signRequest(
      method: 'GET',
      url: '/x',
      accessToken: 't1',
    );
    expect(a, isNotNull);
    expect(b, isNotNull);

    final ja = jsonDecode(utf8.decode(_b64uDecode(a!.split('.')[1]))) as Map;
    final jb = jsonDecode(utf8.decode(_b64uDecode(b!.split('.')[1]))) as Map;
    expect(ja['jti'], isNot(jb['jti']));
  });
}

// ── test helpers ────────────────────────────────────────

Uint8List _b64uDecode(String s) {
  final padded = s + '=' * ((4 - s.length % 4) % 4);
  return base64Url.decode(padded);
}

String _b64u(List<int> bytes) =>
    base64Url.encode(bytes).replaceAll('=', '');

BigInt _bytesToBigInt(Uint8List b) {
  var r = BigInt.zero;
  for (final x in b) {
    r = (r << 8) | BigInt.from(x);
  }
  return r;
}