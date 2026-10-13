/// The seal avatar + identity row shown at the top of the General tab.
///
/// The seal is a rounded circle with a deterministic gradient (from userId)
/// and the user's initials. It replaces photographic uploads entirely:
/// no file, no moderation, and unique per user by construction.
library;

import 'package:flutter/material.dart';

import '../../data/avatar_presets.dart';
import '../../data/models/profile_full.dart';

class ProfileHeader extends StatelessWidget {
  final ProfileFull data;

  const ProfileHeader({super.key, required this.data});

  @override
  Widget build(BuildContext context) {
    final p = data.profile;
    final u = data.user;
    final theme = Theme.of(context);

    final preset = presetForUser(u.id);
    final initials = initialsFor(
      p?.firstName ?? '',
      p?.lastName ?? '',
    );

    final displayName = (p == null ||
            (p.firstName.trim().isEmpty && p.lastName.trim().isEmpty))
        ? u.phone
        : '${p.firstName} ${p.lastName}'.trim();

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          SealAvatar(
            initials: initials,
            preset: preset,
            size: 84,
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

/// The seal — gradient + initials + subtle inner ring.
class SealAvatar extends StatelessWidget {
  final String initials;
  final AvatarPreset preset;
  final double size;

  const SealAvatar({
    super.key,
    required this.initials,
    required this.preset,
    this.size = 84,
  });

  @override
  Widget build(BuildContext context) {
    final textSize = size * 0.42;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: preset.gradient,
        shape: BoxShape.circle,
        boxShadow: [
          BoxShadow(
            color: preset.end.withValues(alpha: 0.35),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Subtle inner ring — gives the seal a "stamped" quality.
          Container(
            width: size - 8,
            height: size - 8,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.28),
                width: 1.2,
              ),
            ),
          ),
          Text(
            initials,
            style: TextStyle(
              color: Colors.white,
              fontSize: textSize,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.5,
            ),
          ),
        ],
      ),
    );
  }
}