// telink_app/lib/core/security/webauthn_client_io.dart
//
// Native WebAuthn client (Android / iOS) via the `passkeys` package.
// Returns maps shaped exactly like @simplewebauthn/server's
// RegistrationResponseJSON / AuthenticationResponseJSON.

import 'dart:io' show Platform;

import 'package:passkeys/authenticator.dart';
import 'package:passkeys/types.dart';

class WebAuthnClient {
  WebAuthnClient();

  final PasskeyAuthenticator _auth = PasskeyAuthenticator();

  static bool get isSupported => Platform.isAndroid || Platform.isIOS;

  Future<Map<String, dynamic>> register(Map<String, dynamic> options) async {
    final rp = (options['rp'] as Map).cast<String, dynamic>();
    final user = (options['user'] as Map).cast<String, dynamic>();
    final selRaw = (options['authenticatorSelection'] as Map?)
            ?.cast<String, dynamic>() ??
        <String, dynamic>{};

    final exclude = ((options['excludeCredentials'] as List?) ?? <dynamic>[])
        .cast<Map<String, dynamic>>()
        .map((e) => CredentialType(
              type: (e['type'] as String?) ?? 'public-key',
              id: e['id'] as String,
              transports:
                  ((e['transports'] as List?) ?? <dynamic>[]).cast<String>(),
            ))
        .toList();

    final pubKeyCredParams =
        ((options['pubKeyCredParams'] as List?) ?? <dynamic>[])
            .cast<Map<String, dynamic>>()
            .map((e) => PubKeyCredParamType(
                  type: (e['type'] as String?) ?? 'public-key',
                  alg: (e['alg'] as num?)?.toInt() ?? -7,
                ))
            .toList();

    final RegisterResponseType r;
    try {
      r = await _auth.register(
        RegisterRequestType(
          challenge: options['challenge'] as String,
          relyingParty: RelyingPartyType(
            id: rp['id'] as String,
            name: (rp['name'] as String?) ?? 'Telink',
          ),
          user: UserType(
            id: user['id'] as String,
            name: user['name'] as String,
            displayName:
                (user['displayName'] as String?) ?? (user['name'] as String),
          ),
          excludeCredentials: exclude,
          pubKeyCredParams: pubKeyCredParams,
          timeout: (options['timeout'] as num?)?.toInt() ?? 60000,
          attestation: (options['attestation'] as String?) ?? 'none',
          authSelectionType: AuthenticatorSelectionType(
            requireResidentKey:
                (selRaw['requireResidentKey'] as bool?) ?? false,
            residentKey: (selRaw['residentKey'] as String?) ?? 'preferred',
            userVerification:
                (selRaw['userVerification'] as String?) ?? 'preferred',
            authenticatorAttachment:
                selRaw['authenticatorAttachment'] as String?,
          ),
        ),
      );
    } catch (e) {
      throw StateError('WebAuthn registration failed: $e');
    }

    return <String, dynamic>{
      'id': r.id,
      'rawId': r.rawId,
      'type': 'public-key',
      'response': <String, dynamic>{
        'clientDataJSON': r.clientDataJSON,
        'attestationObject': r.attestationObject,
        'transports': r.transports.whereType<String>().toList(),
      },
      'clientExtensionResults': r.clientExtensionResults ?? <String, dynamic>{},
    };
  }

  Future<Map<String, dynamic>> login(Map<String, dynamic> options) async {
    final allow = ((options['allowCredentials'] as List?) ?? <dynamic>[])
        .cast<Map<String, dynamic>>()
        .map((e) => CredentialType(
              type: (e['type'] as String?) ?? 'public-key',
              id: e['id'] as String,
              transports:
                  ((e['transports'] as List?) ?? <dynamic>[]).cast<String>(),
            ))
        .toList();

    final AuthenticateResponseType r;
    try {
      r = await _auth.authenticate(
        AuthenticateRequestType(
          relyingPartyId: (options['rpId'] as String?) ?? 'localhost',
          challenge: options['challenge'] as String,
          mediation: MediationType.Optional,
          preferImmediatelyAvailableCredentials: true,
          timeout: (options['timeout'] as num?)?.toInt() ?? 60000,
          userVerification:
              (options['userVerification'] as String?) ?? 'preferred',
          allowCredentials: allow,
        ),
      );
    } catch (e) {
      throw StateError('WebAuthn sign-in failed: $e');
    }

    return <String, dynamic>{
      'id': r.id,
      'rawId': r.rawId,
      'type': 'public-key',
      'response': <String, dynamic>{
        'clientDataJSON': r.clientDataJSON,
        'authenticatorData': r.authenticatorData,
        'signature': r.signature,
        'userHandle': r.userHandle,
      },
      'clientExtensionResults': r.clientExtensionResults ?? <String, dynamic>{},
    };
  }
}