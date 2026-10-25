/// The full /profile/me response shape.
///
/// Reuses the auth feature's `User` and `Profile` classes (imported from
/// user_model.dart). Adds everything the profile completion work introduced.
library;

import '../../../auth/data/models/user_model.dart';
import 'completion.dart';
import 'profile_lists.dart';
import 'profile_singles.dart';

class ProfileFull {
  final User user;
  final Profile? profile;
  final bool hasMedical;
  final Earnings? earnings;
  final CallSmsPrefs? callSmsPrefs;
  final PrivacyPrefs? privacyPrefs;
  final NotificationPrefs? notificationPrefs;
  final List<Skill> skills;
  final List<Education> education;
  final List<Experience> experiences;
  final List<Hobby> hobbies;
  final List<Interest> interests;
  final List<Travel> travels;
  final List<Formation> formations;
  final List<AssociatedName> associatedNames;
  final List<UserService> services;

  const ProfileFull({
    required this.user,
    this.profile,
    this.hasMedical = false,
    this.earnings,
    this.callSmsPrefs,
    this.privacyPrefs,
    this.notificationPrefs,
    this.skills = const [],
    this.education = const [],
    this.experiences = const [],
    this.hobbies = const [],
    this.interests = const [],
    this.travels = const [],
    this.formations = const [],
    this.associatedNames = const [],
    this.services = const [],
  });

  factory ProfileFull.fromJson(Map<String, dynamic> j) {
    List<T> parseList<T>(String key, T Function(Map<String, dynamic>) f) =>
        ((j[key] as List?) ?? const [])
            .map((e) => f((e as Map).cast<String, dynamic>()))
            .toList();

    return ProfileFull(
      user: User.fromJson((j['user'] as Map).cast<String, dynamic>()),
      profile: j['profile'] == null
          ? null
          : Profile.fromJson((j['profile'] as Map).cast<String, dynamic>()),
      hasMedical: (j['hasMedical'] as bool?) ?? false,
      earnings: j['earnings'] == null
          ? null
          : Earnings.fromJson((j['earnings'] as Map).cast<String, dynamic>()),
      callSmsPrefs: j['callSmsPrefs'] == null
          ? null
          : CallSmsPrefs.fromJson(
              (j['callSmsPrefs'] as Map).cast<String, dynamic>()),
      privacyPrefs: j['privacyPrefs'] == null
          ? null
          : PrivacyPrefs.fromJson(
              (j['privacyPrefs'] as Map).cast<String, dynamic>()),
      notificationPrefs: j['notificationPrefs'] == null
          ? null
          : NotificationPrefs.fromJson(
              (j['notificationPrefs'] as Map).cast<String, dynamic>()),
      skills: parseList('skills', Skill.fromJson),
      education: parseList('education', Education.fromJson),
      experiences: parseList('experiences', Experience.fromJson),
      hobbies: parseList('hobbies', Hobby.fromJson),
      interests: parseList('interests', Interest.fromJson),
      travels: parseList('travels', Travel.fromJson),
      formations: parseList('formations', Formation.fromJson),
      associatedNames: parseList('associatedNames', AssociatedName.fromJson),
      services: parseList('services', UserService.fromJson),
    );
  }
}

/// Re-export so consumers of this file can import everything in one line.
typedef ProfileCompletion = CompletionResult;