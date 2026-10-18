/// Tools sheet — quick access. Alarms only now; Notes moved to the
/// profile's inline navbar.
library;

import 'package:flutter/material.dart';

class ToolsSheet extends StatelessWidget {
  const ToolsSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Tools', style: theme.textTheme.titleLarge),
            const SizedBox(height: 4),
            Text(
              'Quick utilities',
              style: theme.textTheme.bodySmall
                  ?.copyWith(color: theme.colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 12),
            ListTile(
              leading: const Icon(Icons.alarm_outlined),
              title: const Text('Alarms'),
              subtitle: const Text('Recurring alarms, synced'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () {
                Navigator.of(context).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Alarms is coming soon.')),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}