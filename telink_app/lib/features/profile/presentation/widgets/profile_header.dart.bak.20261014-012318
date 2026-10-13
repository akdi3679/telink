/// The avatar + identity row shown at the top of the General tab.
///
/// Uses UserAvatar (DiceBear + job badge + gradient ring) which reads the
/// user's id, name, and job title from ProfileFull.
library;

import 'package:flutter/material.dart';

import '../../data/models/profile_full.dart';
import 'user_avatar.dart';

class ProfileHeader extends StatelessWidget {
  final ProfileFull data;

  const ProfileHeader({super.key, required this.data});

  @override
  Widget build(BuildContext context) {
    final p = data.profile;
    final u = data.user;
    final theme = Theme.of(context);

    final displayName = (p == null ||
            (p.firstName.trim().isEmpty && p.lastName.trim().isEmpty))
        ? u.phone
        : '${p.firstName} ${p.lastName}'.trim();

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          UserAvatar(
            userId: u.id,
            firstName: p?.firstName ?? '',
            lastName: p?.lastName ?? '',
            jobTitle: p?.jobTitle,
            size: 88,
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  displayName,
                  style: theme.textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                if (p?.headline != null && p!.headline!.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(
                      p.headline!,
                      style: theme.textTheme.bodyMedium,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                if (p?.jobTitle != null && p!.jobTitle.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(
                      '${p.jobTitle}'
                      '${p.workCompany != null && p.workCompany!.isNotEmpty ? ' at ${p.workCompany}' : ''}',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}