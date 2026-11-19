/// Personal information — read-only.
/// Only the AppBar edit icon opens the editor. Medical card is not tappable.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_full.dart';
import '../providers/profile_providers.dart';
import 'personal_info_edit_page.dart';

class PersonalInfoPage extends ConsumerWidget {
  const PersonalInfoPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(myProfileFullProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Personal information'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_outlined),
            tooltip: 'Edit',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => const PersonalInfoEditPage(),
                ),
              );
            },
          ),
        ],
      ),
      body: async.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (data) => _Body(data: data),
      ),
    );
  }
}

class _Body extends StatelessWidget {
  final ProfileFull data;
  const _Body({required this.data});

  @override
  Widget build(BuildContext context) {
    final p = data.profile;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const _Header('Contact'),
        // Display email/phone only — user-set fields, hidden when empty.
        // Account email/phone (used for login) are NEVER shown on the profile.
        if ((p?.displayEmail ?? '').isNotEmpty)
          _row(Icons.email_outlined, 'Email', p!.displayEmail!),
        if ((p?.displayPhone ?? '').isNotEmpty)
          _row(Icons.phone_outlined, 'Phone', p!.displayPhone!),
        _row(Icons.location_city_outlined, 'City',
            (p?.city?.isNotEmpty ?? false) ? p!.city! : '—'),
        _row(Icons.public, 'Country',
            (p?.country?.isNotEmpty ?? false) ? p!.country! : '—'),
        _row(Icons.home_outlined, 'Address',
            (p?.address?.isNotEmpty ?? false) ? p!.address! : '—'),
        const SizedBox(height: 16),
        const _Header('Personal'),
        _row(Icons.wc_outlined, 'Sexe', _sexeLabel(p?.sexe)),
        if ((p?.username ?? '').isNotEmpty)
          _row(Icons.alternate_email, 'Username', '@${p!.username}'),
        if ((p?.availabilityStatus ?? '').isNotEmpty)
          _row(Icons.circle, 'Availability', p!.availabilityStatus!),
        _row(Icons.cake_outlined, 'Date of birth',
            p?.dateOfBirth?.toString().split(' ').first ?? '—'),
        if (data.associatedNames.isNotEmpty)
          _row(Icons.badge_outlined, 'Nickname', data.associatedNames.first.value),
        const SizedBox(height: 16),
        if ((p?.bio ?? '').isNotEmpty) ...[
          const SizedBox(height: 16),
          const _Header('About'),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Text(
              p!.bio!,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ),
        ],
        if ((p?.supportNeeds ?? const []).isNotEmpty ||
            (p?.supportOffers ?? const []).isNotEmpty) ...[
          const SizedBox(height: 16),
          const _Header('Support'),
          if ((p?.supportNeeds ?? const []).isNotEmpty) ...[
            Text('Needs',
                style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: p!.supportNeeds
                  .map((n) => Chip(label: Text(n)))
                  .toList(),
            ),
            const SizedBox(height: 8),
          ],
          if ((p?.supportOffers ?? const []).isNotEmpty) ...[
            Text('Offers',
                style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: p!.supportOffers
                  .map((n) => Chip(label: Text(n)))
                  .toList(),
            ),
            const SizedBox(height: 8),
          ],
        ],
        const _Header('Medical'),
        const Card(
          child: ListTile(
            leading: Icon(Icons.lock_outline),
            title: Text('Medical information'),
            subtitle: Text(
              'Blood type, allergies, emergency contact, and more. '
              'You control which fields are public. Tap the edit icon to view or edit.',
            ),
          ),
        ),
      ],
    );
  }

  static String _sexeLabel(String? s) {
    if (s == null || s.isEmpty) return '—';
    switch (s) {
      case 'male': return 'Male';
      case 'female': return 'Female';
      case 'other': return 'Other';
      case 'prefer_not_to_say': return 'Prefer not to say';
      default: return s;
    }
  }

  Widget _row(IconData icon, String label, String value) {
    return ListTile(
      leading: Icon(icon),
      title: Text(label,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500)),
      subtitle: Text(value),
      dense: true,
    );
  }
}

class _Header extends StatelessWidget {
  final String text;
  const _Header(this.text);
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Text(text,
          style: Theme.of(context)
              .textTheme
              .titleMedium
              ?.copyWith(fontWeight: FontWeight.w700)),
    );
  }
}