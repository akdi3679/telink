/// Contact tab — read-only for S2. Editors land in a later slice.
///
/// Shows the contact fields the current /profile/me endpoint exposes.
/// When we add more fields (dateOfBirth, address, associated names) in the
/// backend, this page will read them from ProfileFull.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_full.dart';
import '../providers/profile_providers.dart';

class ProfileContactTab extends ConsumerWidget {
  const ProfileContactTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(myProfileFullProvider);

    return async.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text('Could not load contact.\n$e',
              textAlign: TextAlign.center),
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
    final u = data.user;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Contact',
            style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        Card(
          child: Column(
            children: [
              _row(context, Icons.email_outlined, 'Email', u.email),
              _row(context, Icons.phone_outlined, 'Phone', u.phone),
              _row(
                context,
                Icons.location_city_outlined,
                'City',
                (p?.city?.isNotEmpty ?? false) ? p!.city! : '—',
              ),
              _row(
                context,
                Icons.public,
                'Country',
                (p?.country?.isNotEmpty ?? false) ? p!.country! : '—',
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        const Card(
          child: ListTile(
            leading: Icon(Icons.info_outline),
            title: Text('More fields coming soon'),
            subtitle: Text(
              'Date of birth, address, associated names, and other URLs '
              'will appear here once the editors are wired.',
            ),
          ),
        ),
      ],
    );
  }

  Widget _row(BuildContext context, IconData icon, String label, String value) {
    return ListTile(
      leading: Icon(icon),
      title: Text(label,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500)),
      subtitle: Text(value),
      dense: true,
    );
  }
}