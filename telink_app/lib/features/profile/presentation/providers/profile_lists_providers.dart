import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_lists.dart';
import 'profile_providers.dart';

final skillsProvider = FutureProvider<List<Skill>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listSkills();
});

final hobbiesProvider = FutureProvider<List<Hobby>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listHobbies();
});

final interestsProvider = FutureProvider<List<Interest>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listInterests();
});

final associatedNamesProvider =
    FutureProvider<List<AssociatedName>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listAssociatedNames();
});

final educationProvider = FutureProvider<List<Education>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listEducation();
});

final experiencesProvider = FutureProvider<List<Experience>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listExperiences();
});

final travelsProvider = FutureProvider<List<Travel>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listTravels();
});

final formationsProvider = FutureProvider<List<Formation>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listFormations();
});

final servicesProvider = FutureProvider<List<UserService>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listServices();
});