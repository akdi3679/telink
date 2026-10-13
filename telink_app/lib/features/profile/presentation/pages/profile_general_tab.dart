/// General tab — the identity surface.
///
/// Layout:
///   1. Avatar + name + headline + job title (ProfileHeader)
///   2. Completion widget (ring + per-section)
///   3. Bio
///   4. Languages and categories chips
///   5. A grid of 8 shortcuts — one per list entity (skills, education,
///      experience, hobbies, interests, travels, formations, associated names)
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_full.dart';
import '../providers/profile_providers.dart';
import '../widgets/completion_widget.dart';
import '../widgets/profile_header.dart';
import 'lists/associated_names_list_page.dart';
import 'lists/education_list_page.dart';
import 'lists/experience_list_page.dart';
import 'lists/formations_list_page.dart';
import 'lists/hobbies_list_page.dart';
import 'lists/interests_list_page.dart';
import 'lists/skills_list_page.dart';
import 'lists/travels_list_page.dart';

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

    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        ProfileHeader(data: data),
        const CompletionWidget(),

        // Bio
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

        // Languages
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

        // Categories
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

        const SizedBox(height: 20),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Text('Your profile', style: theme.textTheme.titleMedium),
        ),
        const SizedBox(height: 8),

        _Shortcut(
          icon: Icons.bolt_outlined,
          title: 'Skills',
          count: data.skills.length,
          page: const SkillsListPage(),
        ),
        _Shortcut(
          icon: Icons.work_outline,
          title: 'Experience',
          count: data.experiences.length,
          page: const ExperienceListPage(),
        ),
        _Shortcut(
          icon: Icons.school_outlined,
          title: 'Education',
          count: data.education.length,
          page: const EducationListPage(),
        ),
        _Shortcut(
          icon: Icons.workspace_premium_outlined,
          title: 'Formations',
          count: data.formations.length,
          page: const FormationsListPage(),
        ),
        _Shortcut(
          icon: Icons.sports_esports_outlined,
          title: 'Hobbies',
          count: data.hobbies.length,
          page: const HobbiesListPage(),
        ),
        _Shortcut(
          icon: Icons.star_outline,
          title: 'Interests',
          count: data.interests.length,
          page: const InterestsListPage(),
        ),
        _Shortcut(
          icon: Icons.flight_takeoff_outlined,
          title: 'Travels',
          count: data.travels.length,
          page: const TravelsListPage(),
        ),
        _Shortcut(
          icon: Icons.badge_outlined,
          title: 'Associated names',
          count: data.associatedNames.length,
          page: const AssociatedNamesListPage(),
        ),
      ],
    );
  }
}

class _Shortcut extends StatelessWidget {
  final IconData icon;
  final String title;
  final int count;
  final Widget page;

  const _Shortcut({
    required this.icon,
    required this.title,
    required this.count,
    required this.page,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 4),
      child: Card(
        child: ListTile(
          leading: Icon(icon),
          title: Text(title),
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (count == 0)
                Text(
                  'Add',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: theme.colorScheme.primary,
                    fontWeight: FontWeight.w600,
                  ),
                )
              else
                Text(
                  '$count',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              const SizedBox(width: 6),
              const Icon(Icons.chevron_right, size: 20),
            ],
          ),
          onTap: () async {
            await Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => page),
            );
          },
        ),
      ),
    );
  }
}