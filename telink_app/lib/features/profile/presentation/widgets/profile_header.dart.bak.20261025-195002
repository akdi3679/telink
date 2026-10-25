/// Facebook-style profile header.
///
/// Banner + overlapping avatar + name (+ #nickname inline) + headline + meta
/// + connections line. Top-right: three-dot menu (Edit profile).
library;

import 'package:flutter/material.dart';

import '../../data/models/profile_full.dart';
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
              if (headline.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(headline, style: theme.textTheme.bodyMedium),
                ),
              if (jobTitle.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Text(
                    '$jobTitle${workCompany.isNotEmpty ? ' at $workCompany' : ''}',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ),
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