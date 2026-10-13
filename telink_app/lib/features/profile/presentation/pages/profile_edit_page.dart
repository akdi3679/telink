/// Edit profile — full-page editor for the base profile fields.
///
/// Job title is now a searchable picker (ESCO catalog). Everything else is
/// still free text. Backend endpoints unchanged: PATCH /users/me.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/profile_providers.dart';
import 'job_title_picker_page.dart';

class ProfileEditPage extends ConsumerStatefulWidget {
  const ProfileEditPage({super.key});

  @override
  ConsumerState<ProfileEditPage> createState() => _ProfileEditPageState();
}

class _ProfileEditPageState extends ConsumerState<ProfileEditPage> {
  final _jobTitle = TextEditingController();
  final _headline = TextEditingController();
  final _bio = TextEditingController();
  final _workTitle = TextEditingController();
  final _workCompany = TextEditingController();
  final _city = TextEditingController();
  final _country = TextEditingController();
  final _languages = TextEditingController();
  final _categories = TextEditingController();

  bool _loading = false;
  bool _seeded = false;
  String? _error;

  @override
  void dispose() {
    _jobTitle.dispose();
    _headline.dispose();
    _bio.dispose();
    _workTitle.dispose();
    _workCompany.dispose();
    _city.dispose();
    _country.dispose();
    _languages.dispose();
    _categories.dispose();
    super.dispose();
  }

  void _seed() {
    if (_seeded) return;
    final p = ref.read(myProfileProvider).valueOrNull?.profile;
    if (p == null) return;
    _jobTitle.text = p.jobTitle;
    _headline.text = p.headline ?? '';
    _bio.text = p.bio ?? '';
    _workTitle.text = p.workTitle ?? '';
    _workCompany.text = p.workCompany ?? '';
    _city.text = p.city ?? '';
    _country.text = p.country ?? '';
    _languages.text = p.languages.join(', ');
    _categories.text = p.categories.join(', ');
    _seeded = true;
  }

  List<String> _splitCsv(String s) =>
      s.split(',').map((x) => x.trim()).where((x) => x.isNotEmpty).toList();

  Future<void> _pickJobTitle() async {
    final result = await Navigator.of(context).push<String>(
      MaterialPageRoute(
        builder: (_) => JobTitlePickerPage(initial: _jobTitle.text),
      ),
    );
    if (result != null && mounted) {
      setState(() => _jobTitle.text = result);
    }
  }

  Future<void> _save() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await ref.read(profileRepositoryProvider).update({
        'jobTitle': _jobTitle.text.trim(),
        'headline': _headline.text.trim(),
        'bio': _bio.text.trim(),
        'workTitle': _workTitle.text.trim(),
        'workCompany': _workCompany.text.trim(),
        'city': _city.text.trim(),
        'country': _country.text.trim(),
        'languages': _splitCsv(_languages.text),
        'categories': _splitCsv(_categories.text),
      });
      ref.invalidate(myProfileProvider);
      ref.invalidate(myProfileFullProvider);
      if (!mounted) return;
      Navigator.of(context).pop();
    } catch (e) {
      setState(() => _error = 'Could not save. Try again.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(myProfileProvider);
    _seed();

    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            // Job title — searchable picker
            InkWell(
              onTap: _pickJobTitle,
              child: InputDecorator(
                decoration: const InputDecoration(
                  labelText: 'Job title',
                  helperText: 'Tap to search the job catalog',
                  border: OutlineInputBorder(),
                  suffixIcon: Icon(Icons.search),
                ),
                child: Text(
                  _jobTitle.text.isEmpty ? 'Not set' : _jobTitle.text,
                  style: TextStyle(
                    color: _jobTitle.text.isEmpty
                        ? Theme.of(context).hintColor
                        : null,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _headline,
              maxLength: 120,
              decoration: const InputDecoration(
                labelText: 'Headline',
                hintText: 'e.g. Software Engineer in Tunis',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _bio,
              maxLines: 4,
              maxLength: 500,
              decoration: const InputDecoration(
                labelText: 'Bio',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _workTitle,
              decoration: const InputDecoration(
                labelText: 'Work title',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _workCompany,
              decoration: const InputDecoration(
                labelText: 'Work company',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _city,
              decoration: const InputDecoration(
                labelText: 'City',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _country,
              decoration: const InputDecoration(
                labelText: 'Country',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _languages,
              decoration: const InputDecoration(
                labelText: 'Languages (comma separated)',
                hintText: 'Arabic, French, English',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _categories,
              decoration: const InputDecoration(
                labelText: 'Categories (comma separated)',
                hintText: 'engineering, design',
                border: OutlineInputBorder(),
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!,
                  style: TextStyle(
                      color: Theme.of(context).colorScheme.error)),
            ],
            const SizedBox(height: 24),
            FilledButton(
              onPressed: _loading ? null : _save,
              style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16)),
              child: _loading
                  ? const SizedBox(
                      height: 20,
                      width: 20,
                      child: CircularProgressIndicator(strokeWidth: 2))
                  : const Text('Save'),
            ),
          ],
        ),
      ),
    );
  }
}