import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../auth/presentation/providers/auth_providers.dart';
import '../../data/job_titles_repository.dart';

final jobTitlesRepositoryProvider = Provider<JobTitlesRepository>((ref) {
  return JobTitlesRepository(ref.read(dioClientProvider).dio);
});

/// Search job titles by free-text query. Empty query -> empty list.
final jobTitlesSearchProvider =
    FutureProvider.family<List<JobTitleHit>, String>((ref, q) async {
  return ref.read(jobTitlesRepositoryProvider).search(q);
});