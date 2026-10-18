/// Reusable section wrapper for the single-page profile.
///
/// Renders: title row (title + optional edit icon + optional +Add),
/// then the child, then a subtle divider. Consistent across all sections.
library;

import 'package:flutter/material.dart';

class ProfileSection extends StatelessWidget {
  final String title;
  final Widget child;
  final VoidCallback? onAdd;
  final String addLabel;
  final VoidCallback? onEdit;

  const ProfileSection({
    super.key,
    required this.title,
    required this.child,
    this.onAdd,
    this.addLabel = 'Add',
    this.onEdit,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 8, 4),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: theme.textTheme.titleMedium
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
              ),
              if (onEdit != null)
                IconButton(
                  icon: const Icon(Icons.edit_outlined, size: 20),
                  onPressed: onEdit,
                  tooltip: 'Edit',
                ),
              if (onAdd != null)
                TextButton.icon(
                  onPressed: onAdd,
                  icon: const Icon(Icons.add, size: 18),
                  label: Text(addLabel),
                ),
            ],
          ),
        ),
        child,
        const Divider(height: 24, indent: 16, endIndent: 16),
      ],
    );
  }
}