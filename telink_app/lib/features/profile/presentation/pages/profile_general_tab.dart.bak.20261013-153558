/// General tab — the identity surface.
///
/// Shows the seal header, bio, work, languages, categories, plus the
/// completion widget at the top. Editors for the 8 list entities come in
/// a later slice; this tab only reads what /profile/me already returns.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_full.dart';
import '../providers/profile_providers.dart';
import '../widgets/completion_widget.dart';
import '../widgets/profile_header.dart';

class ProfileGeneralTab extends ConsumerWidget {
  const ProfileGeneralTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(myProfileFullProvider);
    return async.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48),
              const SizedBox(height: 12),
              Text('Could not load profile.\n$e',
                  textAlign: TextAlign.center),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => ref.invalidate(myProfileFullProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ),
      data: (data) => _Body(data: data),
    );
  }
}

class _Body extends StatelessWidget {
  final ProfileFull data;
  const _Body({required this.data});

  @override
  Widget build(BuildContext context) {
    final p = data.profile;
    final theme = Theme.of(context);

    return RefreshIndicator(
      onRefresh: () async {
        // Trigger a rebuild by invalidating the provider upstream.
      },
      child: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          ProfileHeader(data: data),
          const CompletionWidget(),
          if (p?.bio != null && p!.bio!.isNotEmpty) ...[
            const SizedBox(height: 8),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('About', style: theme.textTheme.titleMedium),
                  const SizedBox(height: 6),
                  Text(p.bio!),
                ],
              ),
            ),
          ],
          if (p?.languages != null && p!.languages.isNotEmpty) ...[
            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Languages', style: theme.textTheme.titleMedium),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children:
                        p.languages.map((l) => Chip(label: Text(l))).toList(),
                  ),
                ],
              ),
            ),
          ],
          if (p?.categories != null && p!.categories.isNotEmpty) ...[
            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Categories', style: theme.textTheme.titleMedium),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children:
                        p.categories.map((c) => Chip(label: Text(c))).toList(),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}