/// Medical tab — locked behind step-up verification.
///
/// S2 shows a locked card. Tapping "Unlock" runs the SAME step-up flow as
/// recovery codes and passkey management. Full editor + encrypted read/write
/// comes in S5.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../stepup_actions.dart';

class ProfileMedicalTab extends ConsumerWidget {
  const ProfileMedicalTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                Icon(
                  Icons.lock_outline,
                  size: 48,
                  color: theme.colorScheme.primary,
                ),
                const SizedBox(height: 12),
                Text(
                  'Medical information',
                  style: theme.textTheme.titleMedium,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 6),
                Text(
                  'Blood type, allergies, emergency contact — stored '
                  'encrypted on the server. Only you can read them.',
                  style: theme.textTheme.bodySmall,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: () async {
                    final ok = await requireStepUp(context, ref);
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          ok
                              ? 'Verified. Medical editor ships in S5.'
                              : 'Verification cancelled.',
                        ),
                      ),
                    );
                  },
                  icon: const Icon(Icons.verified_user_outlined),
                  label: const Text('Unlock medical info'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}