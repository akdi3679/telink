import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routing/routes.dart';
import '../providers/auth_providers.dart';
import '../providers/signup_providers.dart';

enum _Phase { idle, solving, submitting }

class SignupStartPage extends ConsumerStatefulWidget {
  const SignupStartPage({super.key});

  @override
  ConsumerState<SignupStartPage> createState() => _SignupStartPageState();
}

class _SignupStartPageState extends ConsumerState<SignupStartPage> {
  final _phone = TextEditingController(text: '+216');
  final _email = TextEditingController();
  _Phase _phase = _Phase.idle;
  String? _error;

  bool get _loading => _phase != _Phase.idle;

  @override
  void dispose() {
    _phone.dispose();
    _email.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final phone = _phone.text.trim();
    final email = _email.text.trim();

    if (!RegExp(r'^\+?[1-9]\d{6,14}$').hasMatch(phone)) {
      setState(() => _error = 'Enter a valid phone in E.164 format (+216...)');
      return;
    }
    if (!RegExp(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
        .hasMatch(email)) {
      setState(() => _error = 'Enter a valid email');
      return;
    }

    setState(() {
      _phase = _Phase.solving;
      _error = null;
    });

    try {
      // Best-effort PoW: fetch + solve. If either fails, proceed without
      // PoW — backend will accept when POW_ENFORCED=false (dev), or reject
      // with a clear message in production.
      final pow = ref.read(signupPowServiceProvider);
      final solveStart = DateTime.now();
      final challenge = await pow.fetchChallenge();
      String? challengeId;
      String? solution;
      if (challenge != null) {
        final s = await pow.solve(challenge);
        if (s != null) {
          challengeId = s.challengeId;
          solution = s.solution;
        }
      }
      // Ensure "Securing..." is visible long enough. On localhost the whole
      // cycle is ~150ms — under the ~300ms perceptual threshold. Pad to 800ms.
      final elapsed = DateTime.now().difference(solveStart);
      const minDisplay = Duration(milliseconds: 800);
      if (elapsed < minDisplay) {
        await Future<void>.delayed(minDisplay - elapsed);
      }

      if (!mounted) return;
      setState(() => _phase = _Phase.submitting);

      final id = await ref.read(authRepositoryProvider).signupStart(
            phone,
            email,
            challengeId: challengeId,
            solution: solution,
          );
      ref.read(signupFlowProvider.notifier).setStart(phone, email, id);
      if (!mounted) return;
      context.go(Routes.signupOtp);
    } on DioException catch (e) {
      // Show the backend's message when available (e.g. "Proof-of-work
      // failed", "Disposable email addresses are not allowed", ...).
      final data = e.response?.data;
      final msg = (data is Map && data['message'] is String)
          ? data['message'] as String
          : 'Signup failed. Phone or email may be in use.';
      setState(() => _error = msg);
    } catch (_) {
      setState(() => _error = 'Signup failed. Phone or email may be in use.');
    } finally {
      if (mounted) setState(() => _phase = _Phase.idle);
    }
  }

  String _buttonLabel() {
    switch (_phase) {
      case _Phase.solving:
        return 'Securing...';
      case _Phase.submitting:
        return 'Sending code...';
      case _Phase.idle:
        return 'Send code';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Create account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Start with your phone and email',
                  style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 8),
              const Text('We will send a verification code to your email.'),
              const SizedBox(height: 24),
              TextField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                autofocus: true,
                enabled: !_loading,
                decoration: const InputDecoration(
                  labelText: 'Phone',
                  hintText: '+21612345678',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                enabled: !_loading,
                decoration: const InputDecoration(
                  labelText: 'Email',
                  hintText: 'you@example.com',
                  border: OutlineInputBorder(),
                ),
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(_error!,
                    style: TextStyle(
                        color: Theme.of(context).colorScheme.error)),
              ],
              const SizedBox(height: 24),
              FilledButton(
                onPressed: _loading ? null : _submit,
                style: FilledButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16)),
                child: _loading
                    ? Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          ),
                          const SizedBox(width: 12),
                          Text(_buttonLabel()),
                        ],
                      )
                    : const Text('Send code'),
              ),
              if (_phase == _Phase.solving) ...[
                const SizedBox(height: 12),
                Text(
                  'Verifying your device (a few seconds)...',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}