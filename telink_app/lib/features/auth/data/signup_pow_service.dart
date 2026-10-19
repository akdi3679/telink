/// SignupPowService — proof-of-work solver for signup anti-automation.
///
/// Solve strategy (cross-platform):
///   1. Try `compute()` — real isolate on native, main-thread on web
///   2. Fallback: solve synchronously on the calling thread
///   3. If both fail, return null — caller proceeds without PoW
library;

import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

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
    } catch (e) {
      if (kDebugMode) debugPrint('PoW fetchChallenge failed: $e');
      return null;
    }
  }

  /// Solve. Try compute() (cross-platform). Fall back to synchronous.
  Future<PowSolution?> solve(PowChallenge c) async {
    try {
      final solution = await compute(
        _solveEntry,
        <String, dynamic>{
          'challenge': c.challenge,
          'difficulty': c.difficulty,
        },
      );
      return PowSolution(challengeId: c.challengeId, solution: solution);
    } catch (e) {
      if (kDebugMode) debugPrint('PoW compute failed, trying sync: $e');
    }

    try {
      final solution = _solveSync(c.challenge, c.difficulty);
      return PowSolution(challengeId: c.challengeId, solution: solution);
    } catch (e) {
      if (kDebugMode) debugPrint('PoW sync solve failed: $e');
      return null;
    }
  }
}

/// Entry point for compute(). Must be top-level.
String _solveEntry(Map<String, dynamic> args) {
  return _solveSync(args['challenge'] as String, args['difficulty'] as int);
}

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