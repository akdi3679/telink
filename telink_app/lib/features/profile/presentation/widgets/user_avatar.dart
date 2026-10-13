/// The user's avatar — a layered composition:
///
///   1. A gradient ring derived deterministically from userId (24 palettes).
///   2. Inside, a DiceBear "notionists" illustration, fetched as SVG from
///      our own backend at /avatar/notionists/<userId>.svg.
///   3. A small badge in the corner showing a job-related icon, based on
///      keyword matching against the user's job title.
///
/// While the SVG is loading, or if it fails (server down, offline), we fall
/// back to a gradient seal with the user's initials. The avatar is never
/// blank.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../../auth/presentation/providers/auth_providers.dart';
import '../../data/avatar_presets.dart';
import 'job_group_icon.dart';

class UserAvatar extends ConsumerWidget {
  final String userId;
  final String firstName;
  final String lastName;
  final String? jobTitle;
  final double size;

  const UserAvatar({
    super.key,
    required this.userId,
    required this.firstName,
    required this.lastName,
    this.jobTitle,
    this.size = 84,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preset = presetForUser(userId);
    final initials = initialsFor(firstName, lastName);
    final baseUrl = ref.read(dioClientProvider).dio.options.baseUrl;
    final url =
        '${baseUrl.replaceAll(RegExp(r"/+$"), "")}/avatar/notionists/$userId.svg';

    final badgeSize = size * 0.34;
    final icon = iconForJobTitle(jobTitle);

    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          // Gradient ring
          Container(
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
          ),
          // Inner white gap
          Positioned(
            left: 3,
            top: 3,
            right: 3,
            bottom: 3,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.5),
                  width: 1,
                ),
              ),
            ),
          ),
          // DiceBear SVG or fallback
          Positioned(
            left: 5,
            top: 5,
            right: 5,
            bottom: 5,
            child: ClipOval(
              child: SvgPicture.network(
                url,
                fit: BoxFit.cover,
                placeholderBuilder: (_) => _Fallback(
                  initials: initials,
                  preset: preset,
                ),
                // ignore: deprecated_member_use
                errorBuilder: (_, __, ___) => _Fallback(
                  initials: initials,
                  preset: preset,
                ),
              ),
            ),
          ),
          // Job badge
          Positioned(
            right: -2,
            bottom: -2,
            child: Container(
              width: badgeSize,
              height: badgeSize,
              decoration: BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                border: Border.all(color: preset.end, width: 1.5),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 4,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Center(
                child: Icon(
                  icon,
                  size: badgeSize * 0.55,
                  color: preset.end,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Fallback extends StatelessWidget {
  final String initials;
  final AvatarPreset preset;
  const _Fallback({required this.initials, required this.preset});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        gradient: preset.gradient,
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        initials,
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w700,
          fontSize: 28,
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}