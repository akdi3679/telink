/// Searchable job title picker.
///
/// Queries GET /profile/job-titles?q=... (ESCO catalog, 3043 occupations).
/// Returns the selected preferred label as a string via Navigator.pop.
/// There is no code behind it — the caller just stores the label.
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/job_titles_repository.dart';
import '../providers/job_titles_providers.dart';

class JobTitlePickerPage extends ConsumerStatefulWidget {
  final String? initial;

  const JobTitlePickerPage({super.key, this.initial});

  @override
  ConsumerState<JobTitlePickerPage> createState() => _JobTitlePickerPageState();
}

class _JobTitlePickerPageState extends ConsumerState<JobTitlePickerPage> {
  late final TextEditingController _ctrl;
  Timer? _debounce;
  String _query = '';

  @override
  void initState() {
    super.initState();
    _ctrl = TextEditingController(text: widget.initial ?? '');
    _query = widget.initial ?? '';
    if (_query.length >= 2) {
      // Trigger an immediate search on first open if there's an initial value.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        setState(() {});
      });
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _ctrl.dispose();
    super.dispose();
  }

  void _onChanged(String v) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () {
      if (!mounted) return;
      setState(() => _query = v);
    });
  }

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(jobTitlesSearchProvider(_query));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Choose a job title'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _ctrl,
              autofocus: true,
              decoration: InputDecoration(
                hintText: 'Search e.g. taxi driver, engineer, plumber',
                prefixIcon: const Icon(Icons.search),
                border: const OutlineInputBorder(),
                suffixIcon: _ctrl.text.isEmpty
                    ? null
                    : IconButton(
                        icon: const Icon(Icons.close),
                        onPressed: () {
                          _ctrl.clear();
                          _onChanged('');
                        },
                      ),
              ),
              onChanged: _onChanged,
            ),
          ),
          if (_query.length < 2)
            const Expanded(
              child: Center(
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Text(
                    'Type at least 2 characters to search.',
                    style: TextStyle(color: Colors.grey),
                  ),
                ),
              ),
            )
          else
            Expanded(
              child: async.when(
                loading: () =>
                    const Center(child: CircularProgressIndicator()),
                error: (e, _) => Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text('Search failed.\n$e',
                        textAlign: TextAlign.center),
                  ),
                ),
                data: (hits) {
                  if (hits.isEmpty) {
                    return const Center(
                      child: Padding(
                        padding: EdgeInsets.all(24),
                        child: Text('No matches.'),
                      ),
                    );
                  }
                  return ListView.separated(
                    itemCount: hits.length,
                    separatorBuilder: (_, __) => const Divider(height: 1),
                    itemBuilder: (_, i) => _HitTile(hit: hits[i]),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }
}

class _HitTile extends StatelessWidget {
  final JobTitleHit hit;
  const _HitTile({required this.hit});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      title: Text(hit.preferred),
      subtitle: hit.code != null
          ? Text('ISCO ${hit.code}')
          : null,
      onTap: () => Navigator.of(context).pop(hit.preferred),
    );
  }
}