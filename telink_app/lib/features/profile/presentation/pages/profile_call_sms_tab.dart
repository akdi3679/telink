/// Call & SMS preferences tab — placeholder for S2.
///
/// The backend already exposes GET/PUT /profile/preferences/call-sms.
/// The editor lands in S4 (Contact + Call-SMS + Settings slice).
library;

import 'package:flutter/material.dart';

class ProfileCallSmsTab extends StatelessWidget {
  const ProfileCallSmsTab({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                Icon(Icons.ring_volume_outlined,
                    size: 48, color: theme.colorScheme.primary),
                const SizedBox(height: 12),
                Text(
                  'Call & SMS',
                  style: theme.textTheme.titleMedium,
                ),
                const SizedBox(height: 6),
                Text(
                  'Ringtone, message tone, and instant-message preferences. '
                  'The editor ships in the next slice.',
                  style: theme.textTheme.bodySmall,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}