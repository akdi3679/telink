/// Two floating round buttons, top-right, vertical stack.
///
///   [ ⚙️ ]  → Settings (full page)
///   [ 🛠️ ]  → Tools (bottom sheet with alarms + notes)
library;

import 'package:flutter/material.dart';

import '../pages/settings_page.dart';
import '../pages/tools_sheet.dart';

class ProfileFloatingButtons extends StatelessWidget {
  const ProfileFloatingButtons({super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(8),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          _FloatingRoundButton(
            icon: Icons.settings_outlined,
            tooltip: 'Settings',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const SettingsPage()),
            ),
          ),
          const SizedBox(height: 8),
          _FloatingRoundButton(
            icon: Icons.handyman_outlined,
            tooltip: 'Tools',
            onTap: () => showModalBottomSheet<void>(
              context: context,
              showDragHandle: true,
              builder: (_) => const ToolsSheet(),
            ),
          ),
        ],
      ),
    );
  }
}

class _FloatingRoundButton extends StatelessWidget {
  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;

  const _FloatingRoundButton({
    required this.icon,
    required this.tooltip,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Material(
      color: theme.colorScheme.surface,
      elevation: 4,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: Tooltip(
          message: tooltip,
          child: SizedBox(
            width: 44,
            height: 44,
            child: Icon(icon, size: 20),
          ),
        ),
      ),
    );
  }
}