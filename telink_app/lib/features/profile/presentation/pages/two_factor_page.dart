/// Two-factor authentication overview. Lists the three methods we support
/// and lets the user navigate to each one.
library;

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routing/routes.dart';

class TwoFactorPage extends StatelessWidget {
  const TwoFactorPage({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Two-factor authentication')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Add one or more methods to protect your account. Any of them '
            'can confirm high-risk actions.',
            style: theme.textTheme.bodyMedium,
          ),
          const SizedBox(height: 16),
          Card(
            child: ListTile(
              leading: const Icon(Icons.vpn_key_outlined),
              title: const Text('Passkeys'),
              subtitle: const Text(
                'Sign in with your fingerprint, face, or device PIN. '
                'Strongest method.',
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push(Routes.profilePasskeys),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.help_outline),
              title: const Text('Security questions'),
              subtitle: const Text(
                'Answer 2 of 3 to confirm high-risk actions.',
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push(Routes.profileSecurityQuestions),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.dialpad),
              title: const Text('TOTP authenticator'),
              subtitle: const Text(
                '6-digit codes from an authenticator app.',
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('TOTP is coming soon.')),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}