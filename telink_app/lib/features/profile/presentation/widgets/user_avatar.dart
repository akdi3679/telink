/// UserAvatar — DiceBear neutral illustration clipped to a circle,
/// with a small job-icon badge in the bottom-right corner.
///
/// Uses `notionists-neutral` (no sad faces, no exaggerated expressions).
/// Fallback to initials on the same blue gradient if SVG fails.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../../auth/presentation/providers/auth_providers.dart';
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
    this.size = 88,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final initials = _initials(firstName, lastName);
    final baseUrl = ref.read(dioClientProvider).dio.options.baseUrl;
    final url =
        '${baseUrl.replaceAll(RegExp(r"/+$"), "")}/avatar/notionists/$userId.svg';

    final badgeSize = size * 0.32;
    final icon = iconForJobTitle(jobTitle);

    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            width: size,
            height: size,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFF3B82F6), Color(0xFF1E3A8A)],
              ),
            ),
            clipBehavior: Clip.antiAlias,
            child: ClipOval(
              child: Padding(
                padding: EdgeInsets.all(size * 0.04),
                child: SvgPicture.network(
                  url,
                  width: size,
                  height: size,
                  fit: BoxFit.contain,
                  placeholderBuilder: (_) => _InitialsFallback(
                    initials: initials,
                    size: size,
                  ),
                  // ignore: deprecated_member_use
                  errorBuilder: (_, __, ___) => _InitialsFallback(
                    initials: initials,
                    size: size,
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            right: 0,
            bottom: 0,
            child: Container(
              width: badgeSize,
              height: badgeSize,
              decoration: BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.15),
                    blurRadius: 3,
                    offset: const Offset(0, 1),
                  ),
                ],
              ),
              child: Icon(
                icon,
                size: badgeSize * 0.6,
                color: const Color(0xFF1E3A8A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  static String _initials(String f, String l) {
    final a = f.trim();
    final b = l.trim();
    if (a.isEmpty && b.isEmpty) return '?';
    if (a.isEmpty) return b[0].toUpperCase();
    if (b.isEmpty) return a[0].toUpperCase();
    return (a[0] + b[0]).toUpperCase();
  }
}

class _InitialsFallback extends StatelessWidget {
  final String initials;
  final double size;
  const _InitialsFallback({required this.initials, required this.size});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: Center(
        child: Text(
          initials,
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w700,
            fontSize: size * 0.36,
            letterSpacing: 0.5,
          ),
        ),
      ),
    );
  }
}