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
        ? u.phone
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
                        }
                      },
                      itemBuilder: (_) => const [
                        PopupMenuItem<String>(
                          value: 'edit',
                          child: Text('Edit profile'),
                        ),
                      ],
                    ),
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
                  _MetaItem(icon: Icons.email_outlined, text: u.email),
                  _MetaItem(icon: Icons.phone_outlined, text: u.phone),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                '0 connections · 0 supporters',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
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