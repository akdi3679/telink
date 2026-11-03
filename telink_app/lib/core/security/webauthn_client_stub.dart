/// Non-web, non-mobile stub. Only reached on platforms with neither
/// `dart.library.js_interop` nor `dart.library.io` (rare).
class WebAuthnClient {
  static bool get isSupported => false;

  Future<Map<String, dynamic>> register(Map<String, dynamic> options) {
    throw UnsupportedError('Passkeys are not supported on this platform');
  }

  Future<Map<String, dynamic>> login(Map<String, dynamic> options) {
    throw UnsupportedError('Passkeys are not supported on this platform');
  }
}