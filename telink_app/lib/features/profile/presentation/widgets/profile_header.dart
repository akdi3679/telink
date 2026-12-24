/// Facebook-style profile header.
///
/// Banner + overlapping avatar + name (+ #nickname inline) + headline + meta
/// + connections line. Top-right: three-dot menu (Edit profile).
library;

import 'package:flutter/material.dart';

import '../../data/models/profile_full.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/models/profile_lists.dart';
import '../providers/profile_lists_providers.dart';
import '../pages/personal_info_page.dart';
import 'user_avatar.dart';
import '../../data/network_repository.dart';
import '../providers/network_providers.dart';

class ProfileHeader extends StatelessWidget {
  final ProfileFull data;
  final bool isMe;

  const ProfileHeader({
    super.key,
    required this.data,
    this.isMe = true,
  });

  @override
  Widget build(BuildContext context) {
    final p = data.profile;
    final u = data.user;
    final theme = Theme.of(context);

    final displayName = (p == null ||
            (p.firstName.trim().isEmpty && p.lastName.trim().isEmpty))
        ? ((p?.username?.isNotEmpty ?? false) ? '@${p!.username}' : 'User')
        : '${p.firstName} ${p.lastName}'.trim();

    final nickname = data.associatedNames.isNotEmpty
        ? data.associatedNames.first.value
        : null;

    final username = p?.username;

    final city = p?.city ?? '';
    final country = p?.country ?? '';
    final location = [city, country].where((s) => s.isNotEmpty).join(', ');

    final headline = p?.headline ?? '';
    final jobTitle = p?.jobTitle ?? '';
    final workCompany = p?.workCompany ?? '';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Banner
        Container(
          height: 140,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFF4A6CF7), Color(0xFF1E3A8A)],
            ),
          ),
        ),
        // Avatar overlapping banner
        Transform.translate(
          offset: const Offset(0, -40),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Container(
                  padding: const EdgeInsets.all(3),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                  child: UserAvatar(
                    userId: u.id,
                    firstName: p?.firstName ?? '',
                    lastName: p?.lastName ?? '',
                    jobTitle: p?.jobTitle,
                    size: 92,
                  ),
                ),
              ],
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 8, 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Name row with 3-dot menu on the right
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(top: 4, right: 8),
                      child: RichText(
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        text: TextSpan(
                          style: theme.textTheme.headlineSmall
                              ?.copyWith(fontWeight: FontWeight.w800),
                          children: [
                            TextSpan(text: displayName),
                            if (nickname != null && nickname.isNotEmpty)
                              TextSpan(
                                text: '  #$nickname',
                                style: theme.textTheme.titleSmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  if (isMe)
                    PopupMenuButton<String>(
                      icon: const Icon(Icons.more_vert),
                      tooltip: 'More',
                      onSelected: (value) {
                        if (value == 'edit') {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const PersonalInfoPage(),
                            ),
                          );
                        } else if (value == 'support' && p != null) {
                          _showSupportSheet(context, p);
                        }
                      },
                      itemBuilder: (_) => [
                        const PopupMenuItem<String>(
                          value: 'edit',
                          child: Text('Edit profile'),
                        ),
                        const PopupMenuItem<String>(
                          value: 'support',
                            child: Row(
                              children: [
                                Icon(Icons.volunteer_activism_outlined,
                                    size: 18),
                                SizedBox(width: 8),
                                Text('Support'),
                              ],
                            ),
                          ),
                      ],
                    )
                  else
                    _NetworkActionButton(userId: u.id, profile: p),
                ],
              ),
              if (username != null && username.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Text(
                    '@$username',
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: theme.colorScheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),              if (headline.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(headline, style: theme.textTheme.bodyMedium),
                ),
              if (headline.isEmpty && jobTitle.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(
                    '$jobTitle${workCompany.isNotEmpty ? ' at $workCompany' : ''}',
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ),
              if ((p?.availabilityStatus ?? '').isNotEmpty) ...[
                const SizedBox(height: 6),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: const BoxDecoration(
                        color: Color(0xFF22C55E),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      p!.availabilityStatus!,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ],

              const SizedBox(height: 8),
              Wrap(
                spacing: 12,
                runSpacing: 4,
                children: [
                  if (location.isNotEmpty)
                    _MetaItem(icon: Icons.location_on_outlined, text: location),
                  // Account email/phone are NEVER shown on the profile.
                  // Only user-set display fields, hidden when empty (M2).
                  if ((p?.displayEmail ?? '').isNotEmpty)
                    _MetaItem(icon: Icons.email_outlined, text: p!.displayEmail!),
                  if ((p?.displayPhone ?? '').isNotEmpty)
                    _MetaItem(icon: Icons.phone_outlined, text: p!.displayPhone!),
                ],
              ),
              const SizedBox(height: 10),
              _NetworkCounts(userId: u.id, isMe: isMe),
              const _ServicesToggle(),
            ],
          ),
        ),
      ],
    );
  }
}

class _MetaItem extends StatelessWidget {
  final IconData icon;
  final String text;
  const _MetaItem({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: theme.colorScheme.onSurfaceVariant),
        const SizedBox(width: 4),
        Text(
          text,
          style: theme.textTheme.bodySmall
              ?.copyWith(color: theme.colorScheme.onSurfaceVariant),
        ),
      ],
    );
  }
}

class _ServicesToggle extends ConsumerStatefulWidget {
  const _ServicesToggle();
  @override
  ConsumerState<_ServicesToggle> createState() => _ServicesToggleState();
}

class _ServicesToggleState extends ConsumerState<_ServicesToggle> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(servicesProvider);
    return async.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (services) {
        if (services.isEmpty) return const SizedBox.shrink();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextButton.icon(
              onPressed: () => setState(() => _expanded = !_expanded),
              style: TextButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              icon: Icon(
                _expanded ? Icons.expand_less : Icons.expand_more,
                size: 18,
              ),
              label: Text('Services (${services.length})'),
            ),
            if (_expanded)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: SizedBox(
                  height: 130,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: services.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 10),
                    itemBuilder: (_, i) => _ServiceCard(service: services[i]),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _ServiceCard extends StatelessWidget {
  final UserService service;
  const _ServiceCard({required this.service});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      width: 220,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest.withValues(alpha: 0.4),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: theme.colorScheme.outlineVariant),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(_icon(service.serviceType),
                  size: 18, color: theme.colorScheme.primary),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: service.isFree
                      ? Colors.green.shade50
                      : theme.colorScheme.primary.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  service.priceLabel,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: service.isFree
                        ? Colors.green.shade800
                        : theme.colorScheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(service.title,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.titleSmall
                  ?.copyWith(fontWeight: FontWeight.w700)),
          if (service.description != null && service.description!.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Text(service.description!,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall),
            ),
          const Spacer(),
          if (service.timeFrom != null && service.timeTo != null)
            Text('${service.timeFrom}–${service.timeTo}',
                style: theme.textTheme.labelSmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                )),
        ],
      ),
    );
  }

  static IconData _icon(String type) {
    switch (type) {
      case 'volunteer': return Icons.volunteer_activism;
      case 'paid': return Icons.payments_outlined;
      default: return Icons.work_outline;
    }
  }
}

class _NetworkCounts extends ConsumerWidget {
  final String userId;
  final bool isMe;
  const _NetworkCounts({required this.userId, required this.isMe});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(networkCountsProvider(userId));
    final theme = Theme.of(context);
    return async.when(
      loading: () => Text(
        '· · ·',
        style: theme.textTheme.bodySmall?.copyWith(
          color: theme.colorScheme.onSurfaceVariant,
        ),
      ),
      error: (_, __) => const SizedBox.shrink(),
      data: (c) {
        final parts = <String>[
          '${c.followers} ${c.followers == 1 ? 'follower' : 'followers'}',
          '${c.connections} ${c.connections == 1 ? 'connection' : 'connections'}',
          if (isMe && c.friends != null)
            '${c.friends} ${c.friends == 1 ? 'friend' : 'friends'}',
        ];
        return Text(
          parts.join(' · '),
          style: theme.textTheme.bodySmall?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
        );
      },
    );
  }
}

class _NetworkActionButton extends ConsumerWidget {
  final String userId;
  final dynamic profile;
  const _NetworkActionButton({required this.userId, this.profile});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(networkStatusProvider(userId));
    final status = async.valueOrNull;

    Future<void> act(String action) async {
      try {
        final repo = ref.read(networkRepositoryProvider);
        switch (action) {
          case 'follow_on': await repo.follow(userId); break;
          case 'follow_off': await repo.unfollow(userId); break;
          case 'connect_req': await repo.requestConnect(userId); break;
          case 'connect_acc': await repo.acceptConnect(userId); break;
          case 'connect_off': await repo.removeConnect(userId); break;
          case 'friend_req': await repo.requestFriend(userId); break;
          case 'friend_acc': await repo.acceptFriend(userId); break;
          case 'friend_off': await repo.removeFriend(userId); break;
          case 'support':
            if (context.mounted) _showSupportSheet(context, profile);
            break;
        }
        ref.invalidate(networkStatusProvider(userId));
        ref.invalidate(networkCountsProvider(userId));
      } catch (e) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Failed: $e')),
          );
        }
      }
    }

    final followLabel = (status?.following ?? false) ? 'Unfollow' : 'Follow';
    String connectLabel = 'Connect request';
    String connectAction = 'connect_req';
    bool connectEnabled = true;
    if (status != null) {
      switch (status.connectStatus) {
        case 'connected':
          connectLabel = 'Remove connection';
          connectAction = 'connect_off';
          break;
        case 'pending_outgoing':
          connectLabel = 'Connect (pending)';
          connectEnabled = false;
          break;
        case 'pending_incoming':
          connectLabel = 'Accept connection';
          connectAction = 'connect_acc';
          break;
      }
    }
    String friendLabel = 'Friend request';
    String friendAction = 'friend_req';
    bool friendEnabled = true;
    if (status != null) {
      switch (status.friendStatus) {
        case 'friends':
          friendLabel = 'Remove friend';
          friendAction = 'friend_off';
          break;
        case 'pending_outgoing':
          friendLabel = 'Friend (pending)';
          friendEnabled = false;
          break;
        case 'pending_incoming':
          friendLabel = 'Accept friend';
          friendAction = 'friend_acc';
          break;
      }
    }

    return PopupMenuButton<String>(
      icon: const Icon(Icons.person_add_alt_1_outlined),
      tooltip: 'Add',
      onSelected: act,
      itemBuilder: (_) => [
        PopupMenuItem(
          value: (status?.following ?? false) ? 'follow_off' : 'follow_on',
          child: Text(followLabel),
        ),
        PopupMenuItem(
          value: connectAction,
          enabled: connectEnabled,
          child: Text(connectLabel),
        ),
        PopupMenuItem(
          value: friendAction,
          enabled: friendEnabled,
          child: Text(friendLabel),
        ),
      ],
    );
  }
}


void _showSupportSheet(BuildContext context, dynamic profile) {
  final needs = List<String>.from(profile.supportNeeds ?? const []);
  final offers = List<String>.from(profile.supportOffers ?? const []);
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    builder: (_) => Padding(
      padding: EdgeInsets.only(
        left: 16,
        right: 16,
        top: 16,
        bottom: MediaQuery.of(context).viewInsets.bottom + 16,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.volunteer_activism_outlined),
              const SizedBox(width: 8),
              Text(
                'Support',
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (needs.isNotEmpty) ...[
            Text('They need',
                style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: needs
                  .map((n) => Chip(label: Text(n)))
                  .toList(),
            ),
            const SizedBox(height: 16),
          ],
          if (offers.isNotEmpty) ...[
            Text('They can offer',
                style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: offers
                  .map((n) => Chip(label: Text(n)))
                  .toList(),
            ),
            const SizedBox(height: 16),
          ],
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: () {
                Navigator.of(context).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Messaging coming soon'),
                  ),
                );
              },
              icon: const Icon(Icons.send_outlined, size: 18),
              label: const Text('Reach out'),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Direct money transfer coming in a future update.',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
          ),
        ],
      ),
    ),
  );
}