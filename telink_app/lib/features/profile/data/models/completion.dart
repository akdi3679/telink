/// Response shape from GET /profile/completion.
library;

class CompletionSection {
  final String key;
  final String label;
  final int filled;
  final int total;
  final List<String> missing;
  const CompletionSection({
    required this.key,
    required this.label,
    required this.filled,
    required this.total,
    this.missing = const [],
  });
  double get ratio => total == 0 ? 0 : filled / total;
  bool get isComplete => filled >= total;
  factory CompletionSection.fromJson(Map<String, dynamic> j) =>
      CompletionSection(
        key: j['key'] as String,
        label: j['label'] as String,
        filled: (j['filled'] as num).toInt(),
        total: (j['total'] as num).toInt(),
        missing: ((j['missing'] as List?) ?? const [])
            .map((e) => e.toString())
            .toList(),
      );
}

class CompletionResult {
  final int percent;
  final List<CompletionSection> sections;
  const CompletionResult({required this.percent, required this.sections});
  factory CompletionResult.fromJson(Map<String, dynamic> j) =>
      CompletionResult(
        percent: (j['percent'] as num).toInt(),
        sections: ((j['sections'] as List?) ?? const [])
            .map((e) =>
                CompletionSection.fromJson((e as Map).cast<String, dynamic>()))
            .toList(),
      );
}