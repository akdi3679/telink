/// Curated gradient palette for user seals (avatars).
///
/// 24 pairs, hand-picked to feel premium and quiet. No neon, no pastel.
/// The gradient is derived deterministically from `userId`, so the same
/// user always sees the same color on every device — no uploads, no
/// accounts, no moderation surface.
library;

import 'package:flutter/material.dart';

class AvatarPreset {
  final String id;
  final Color start;
  final Color end;

  const AvatarPreset({
    required this.id,
    required this.start,
    required this.end,
  });

  LinearGradient get gradient => LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [start, end],
      );
}

const List<AvatarPreset> kAvatarPresets = [
  AvatarPreset(id: 'midnight', start: Color(0xFF1E3A8A), end: Color(0xFF0F172A)),
  AvatarPreset(id: 'forest',   start: Color(0xFF166534), end: Color(0xFF14532D)),
  AvatarPreset(id: 'burgundy', start: Color(0xFF7F1D1D), end: Color(0xFF4C0519)),
  AvatarPreset(id: 'amber',    start: Color(0xFFB45309), end: Color(0xFF78350F)),
  AvatarPreset(id: 'graphite', start: Color(0xFF334155), end: Color(0xFF0F172A)),
  AvatarPreset(id: 'plum',     start: Color(0xFF6B21A8), end: Color(0xFF3B0764)),
  AvatarPreset(id: 'ocean',    start: Color(0xFF0E7490), end: Color(0xFF164E63)),
  AvatarPreset(id: 'sand',     start: Color(0xFFA16207), end: Color(0xFF78350F)),
  AvatarPreset(id: 'rust',     start: Color(0xFFC2410C), end: Color(0xFF7C2D12)),
  AvatarPreset(id: 'moss',     start: Color(0xFF4D7C0F), end: Color(0xFF365314)),
  AvatarPreset(id: 'coral',    start: Color(0xFFF97316), end: Color(0xFFC2410C)),
  AvatarPreset(id: 'lavender', start: Color(0xFF8B5CF6), end: Color(0xFF6D28D9)),
  AvatarPreset(id: 'espresso', start: Color(0xFF44403C), end: Color(0xFF1C1917)),
  AvatarPreset(id: 'steel',    start: Color(0xFF475569), end: Color(0xFF1E293B)),
  AvatarPreset(id: 'rose',     start: Color(0xFFBE185D), end: Color(0xFF831843)),
  AvatarPreset(id: 'pine',     start: Color(0xFF047857), end: Color(0xFF064E3B)),
  AvatarPreset(id: 'aubergine',start: Color(0xFF581C87), end: Color(0xFF3B0764)),
  AvatarPreset(id: 'honey',    start: Color(0xFFCA8A04), end: Color(0xFF854D0E)),
  AvatarPreset(id: 'ink',      start: Color(0xFF1F2937), end: Color(0xFF030712)),
  AvatarPreset(id: 'sakura',   start: Color(0xFFF472B6), end: Color(0xFFBE185D)),
  AvatarPreset(id: 'copper',   start: Color(0xFFEA580C), end: Color(0xFF9A3412)),
  AvatarPreset(id: 'jade',     start: Color(0xFF059669), end: Color(0xFF065F46)),
  AvatarPreset(id: 'wine',     start: Color(0xFF9F1239), end: Color(0xFF4C0519)),
  AvatarPreset(id: 'dusk',     start: Color(0xFF7E22CE), end: Color(0xFF4C1D95)),
];

/// FNV-1a hash. Stable across platforms and Flutter versions.
int _fnv1a(String s) {
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) {
    h ^= s.codeUnitAt(i);
    h = (h * 0x01000193) & 0xFFFFFFFF;
  }
  return h;
}

/// Pick a preset deterministically from a user id.
AvatarPreset presetForUser(String userId) {
  if (userId.isEmpty) return kAvatarPresets.first;
  final h = _fnv1a(userId);
  return kAvatarPresets[h % kAvatarPresets.length];
}

/// Compute initials for a name. Falls back to "?" when both are empty.
String initialsFor(String firstName, String lastName) {
  final f = firstName.trim();
  final l = lastName.trim();
  if (f.isEmpty && l.isEmpty) return '?';
  if (f.isEmpty) return l[0].toUpperCase();
  if (l.isEmpty) return f[0].toUpperCase();
  return (f[0] + l[0]).toUpperCase();
}