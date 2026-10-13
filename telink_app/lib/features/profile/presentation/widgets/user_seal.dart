/// UserSeal — initials on a unique gradient derived from userId.
///
/// No DiceBear. No image. No upload. No gender. No rings.
///
///   ┌─────┐
///   │ AB  │   ← initials on a soft brand-tinted gradient
///   └─────┘
///
/// The gradient is deterministic per user (FNV-1a of userId), so every user
/// gets their own tint, consistent across devices. The palette is brand
/// blue + neutrals — quiet, professional, LinkedIn-adjacent.
library;

import 'package:flutter/material.dart';

class UserSeal extends StatelessWidget {
  final String userId;
  final String firstName;
  final String lastName;
  final double size;

  const UserSeal({
    super.key,
    required this.userId,
    required this.firstName,
    required this.lastName,
    this.size = 84,
  });

  @override
  Widget build(BuildContext context) {
    final colors = _paletteFor(userId);
    final initials = _initials(firstName, lastName);
    final textSize = size * 0.38;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: colors,
        ),
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        initials,
        style: TextStyle(
          color: Colors.white,
          fontSize: textSize,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.5,
        ),
      ),
    );
  }

  static String _initials(String first, String last) {
    final f = first.trim();
    final l = last.trim();
    if (f.isEmpty && l.isEmpty) return '?';
    if (f.isEmpty) return l[0].toUpperCase();
    if (l.isEmpty) return f[0].toUpperCase();
    return (f[0] + l[0]).toUpperCase();
  }

  static int _fnv1a(String s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.codeUnitAt(i);
      h = (h * 0x01000193) & 0xFFFFFFFF;
    }
    return h;
  }

  /// 12 curated palettes. All blue-adjacent, professional, no neon.
  static List<Color> _paletteFor(String userId) {
    if (userId.isEmpty) return _palettes.first;
    final idx = _fnv1a(userId) % _palettes.length;
    return _palettes[idx];
  }

  static const List<List<Color>> _palettes = [
    [Color(0xFF1E3A8A), Color(0xFF3B82F6)], // deep blue -> bright blue
    [Color(0xFF1E40AF), Color(0xFF60A5FA)], // navy -> sky
    [Color(0xFF0F172A), Color(0xFF334155)], // ink -> slate
    [Color(0xFF1E293B), Color(0xFF64748B)], // dark slate -> light slate
    [Color(0xFF0369A1), Color(0xFF38BDF8)], // cyan-900 -> cyan-400
    [Color(0xFF1E3A8A), Color(0xFF2541B2)], // brand dark -> brand
    [Color(0xFF155E75), Color(0xFF0891B2)], // teal-800 -> teal-600
    [Color(0xFF334155), Color(0xFF94A3B8)], // slate-700 -> slate-400
    [Color(0xFF1F2937), Color(0xFF4B5563)], // gray-800 -> gray-600
    [Color(0xFF0C4A6E), Color(0xFF0EA5E9)], // sky-900 -> sky-500
    [Color(0xFF1E293B), Color(0xFF475569)], // neutral pro
    [Color(0xFF111827), Color(0xFF374151)], // neutral darker
  ];
}