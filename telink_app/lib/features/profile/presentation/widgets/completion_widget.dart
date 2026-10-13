/// Completion widget — circular progress + per-section breakdown.
///
/// Reads GET /profile/completion (myCompletionProvider). Sections that are
/// complete show a check; incomplete sections show a count and a small "Add"
/// hint. Navigation to editors is wired in a later slice.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/completion.dart';
import '../providers/profile_providers.dart';

class CompletionWidget extends ConsumerWidget {
  const CompletionWidget({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(myCompletionProvider);
    final theme = Theme.of(context);

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: async.when(
          loading: () => const SizedBox(
            height: 120,
            child: Center(child: CircularProgressIndicator()),
          ),
          error: (e, _) => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Could not load completion',
                style: theme.textTheme.titleMedium,
              ),
              const SizedBox(height: 4),
              Text('$e', style: theme.textTheme.bodySmall),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () => ref.invalidate(myCompletionProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
          data: (c) => _CompletionBody(data: c),
        ),
      ),
    );
  }
}

class _CompletionBody extends StatelessWidget {
  final CompletionResult data;
  const _CompletionBody({required this.data});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            _Ring(percent: data.percent),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Your profile',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    data.percent >= 100
                        ? 'Complete — great work.'
                        : 'Complete the fields below to reach 100%.',
                    style: theme.textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        const Divider(height: 1),
        const SizedBox(height: 8),
        ...data.sections.map(
          (s) => _SectionRow(section: s),
        ),
      ],
    );
  }
}

class _Ring extends StatelessWidget {
  final int percent;
  const _Ring({required this.percent});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return SizedBox(
      width: 72,
      height: 72,
      child: Stack(
        alignment: Alignment.center,
        children: [
          SizedBox(
            width: 72,
            height: 72,
            child: CircularProgressIndicator(
              value: (percent / 100).clamp(0.0, 1.0),
              strokeWidth: 6,
              backgroundColor: theme.colorScheme.surfaceContainerHighest,
              valueColor: AlwaysStoppedAnimation<Color>(
                theme.colorScheme.primary,
              ),
            ),
          ),
          Text(
            '$percent%',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _SectionRow extends StatelessWidget {
  final CompletionSection section;
  const _SectionRow({required this.section});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final complete = section.isComplete;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(
            complete ? Icons.check_circle : Icons.radio_button_unchecked,
            size: 18,
            color: complete
                ? Colors.green
                : theme.colorScheme.onSurfaceVariant,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              section.label,
              style: theme.textTheme.bodyMedium,
            ),
          ),
          Text(
            complete ? 'OK' : '${section.filled}/${section.total}',
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}