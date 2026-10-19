/// SignupPowService — proof-of-work solver for signup anti-automation.
///
/// Fetches a challenge from GET /auth/signup/challenge, then finds an
/// integer `n` such that SHA-256(`${challenge}:${n}`) has N leading zero
/// bits. Runs the hash loop in an isolate so the UI stays at 60fps.
///
/// Best-effort: if any step fails, callers proceed without PoW and let the
/// backend accept or reject. In production with POW_ENFORCED=true, missing
/// PoW returns 400 with a clear message.
library;

import 'dart:convert';
import 'dart:isolate';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:dio/dio.dart';

class PowChallenge {
  final String challengeId;
  final String challenge;
  final int difficulty;

  const PowChallenge({
    required this.challengeId,
    required this.challenge,
    required this.difficulty,
  });
}

class PowSolution {
  final String challengeId;
  final String solution;

  const PowSolution({
    required this.challengeId,
    required this.solution,
  });
}

class SignupPowService {
  final Dio _dio;

  SignupPowService(this._dio);

  /// Fetch a challenge. Returns null on any failure — caller falls back to
  /// calling /auth/signup/start without PoW.
  Future<PowChallenge?> fetchChallenge() async {
    try {
      final res = await _dio.get('/auth/signup/challenge');
      final data = (res.data as Map).cast<String, dynamic>();
      return PowChallenge(
        challengeId: data['challengeId'] as String,
        challenge: data['challenge'] as String,
        difficulty: (data['difficulty'] as num).toInt(),
      );
    } catch (_) {
      return null;
    }
  }

  /// Solve the challenge in an isolate. Returns null on any failure.
  Future<PowSolution?> solve(PowChallenge c) async {
    try {
      final solution = await Isolate.run(
        () => _solveSync(c.challenge, c.difficulty),
      );
      return PowSolution(challengeId: c.challengeId, solution: solution);
    } catch (_) {
      return null;
    }
  }
}

/// Synchronous solve — runs inside the isolate.
String _solveSync(String challenge, int difficulty) {
  const maxTries = 50000000;
  for (var n = 0; n < maxTries; n++) {
    final bytes = utf8.encode('$challenge:$n');
    final hash = sha256.convert(bytes).bytes;
    if (_hasLeadingZeroBits(hash, difficulty)) {
      return n.toString();
    }
  }
  throw StateError('PoW not solvable within $maxTries tries');
}

bool _hasLeadingZeroBits(List<int> buf, int bits) {
  final fullBytes = bits ~/ 8;
  final remainingBits = bits % 8;

  for (var i = 0; i < fullBytes; i++) {
    if (buf[i] != 0) return false;
  }

  if (remainingBits > 0) {
    final mask = (0xff << (8 - remainingBits)) & 0xff;
    if ((buf[fullBytes] & mask) != 0) return false;
  }

  return true;
}

// Silences "unused import" for Uint8List — kept for future optimization.
// ignore: unused_element
Uint8List _unused() => Uint8List(0);