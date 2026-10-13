import 'package:dio/dio.dart';

class JobTitleHit {
  final String id;
  final String? code;
  final String preferred;
  final List<String> altLabels;
  final String? iscoGroup;

  const JobTitleHit({
    required this.id,
    this.code,
    required this.preferred,
    this.altLabels = const [],
    this.iscoGroup,
  });

  factory JobTitleHit.fromJson(Map<String, dynamic> j) => JobTitleHit(
        id: j['id'] as String,
        code: j['code'] as String?,
        preferred: j['preferred'] as String,
        altLabels: ((j['altLabels'] as List?) ?? const [])
            .map((e) => e.toString())
            .toList(),
        iscoGroup: j['iscoGroup'] as String?,
      );
}

class JobTitlesRepository {
  final Dio _dio;
  JobTitlesRepository(this._dio);

  /// Search the ESCO catalog.
  ///
  /// [overrideToken] is used during signup where we hold a signup-scoped
  /// JWT instead of a session access token.
  Future<List<JobTitleHit>> search(
    String q, {
    int limit = 20,
    String? overrideToken,
  }) async {
    if (q.trim().length < 2) return const [];
    final res = await _dio.get(
      '/profile/job-titles',
      queryParameters: {'q': q, 'limit': limit},
      options: (overrideToken != null && overrideToken.isNotEmpty)
          ? Options(headers: {'Authorization': 'Bearer $overrideToken'})
          : null,
    );
    return ((res.data as List?) ?? const [])
        .map((e) => JobTitleHit.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }
}