import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_full.dart';
import '../../data/roles_repository.dart';
import '../providers/profile_lists_providers.dart';
import '../providers/profile_providers.dart';
import 'lists/education_list_page.dart';
import 'lists/experience_list_page.dart';

/// Current State page â€” one dynamic form driven by the selected role.
/// Shows: role chips, job/study fields based on role, Save, Add buttons.
class CurrentStatePage extends ConsumerStatefulWidget {
  const CurrentStatePage({super.key});
  @override
  ConsumerState<CurrentStatePage> createState() => _CurrentStatePageState();
}

class _CurrentStatePageState extends ConsumerState<CurrentStatePage> {
  final _jobTitle = TextEditingController();
  final _company = TextEditingController();
  final _location = TextEditingController();
  final _country = TextEditingController();
  final _website = TextEditingController();
  final _hours = TextEditingController();
  final _rate = TextEditingController();
  final _currency = TextEditingController(text: 'TND');
  final _jobDesc = TextEditingController();

  final _school = TextEditingController();
  final _degree = TextEditingController();
  final _field = TextEditingController();
  final _studyLocation = TextEditingController();
  final _studyCountry = TextEditingController();
  final _studyDesc = TextEditingController();
  bool _currentlyStudying = false;

  String? _pendingRole;
  bool _seeded = false;
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_jobTitle, _company, _location, _country, _website,
      _hours, _rate, _currency, _jobDesc, _school, _degree, _field,
      _studyLocation, _studyCountry, _studyDesc]) {
      c.dispose();
    }
    super.dispose();
  }

  bool _isJobRole(String? role) =>
      role != null && ['employee', 'freelancer', 'entrepreneur', 'investor'].contains(role);

  bool _isStudyRole(String? role) => role == 'student';

  void _seed(ProfileFull? data, RolesData? roles) {
    if (_seeded || data == null || roles == null) return;
    final exp = data.experiences.where((e) => e.isPrimary).toList();
    final edu = data.education.where((e) => e.isPrimary).toList();
    if (exp.isNotEmpty) {
      final e = exp.first;
      _jobTitle.text = e.jobTitle;
      _company.text = e.companyName;
      _location.text = e.location ?? '';
      _country.text = e.country ?? '';
      _website.text = e.companyWebsite ?? '';
      _hours.text = e.hoursPerWeek?.toString() ?? '';
      _rate.text = e.hourlyRate?.toString() ?? '';
      _currency.text = e.currency ?? 'TND';
      _jobDesc.text = e.description ?? '';
    }
    if (edu.isNotEmpty) {
      final e = edu.first;
      _school.text = e.school;
      _degree.text = e.degree ?? '';
      _field.text = e.fieldOfStudy ?? '';
      _studyLocation.text = e.location ?? '';
      _studyCountry.text = e.country ?? '';
      _studyDesc.text = e.description ?? '';
      _currentlyStudying = e.currentlyStudying;
    }
    _pendingRole = roles.current;
    _seeded = true;
  }

  void _pickRole(String newRole) {
    if (_pendingRole == newRole) return;
    final sameCategory =
        (_isJobRole(_pendingRole) && _isJobRole(newRole)) ||
        (_isStudyRole(_pendingRole) && _isStudyRole(newRole)) ||
        (_pendingRole == 'personal_use' && newRole == 'personal_use');
    setState(() {
      _pendingRole = newRole;
      if (!sameCategory) {
        _jobTitle.clear(); _company.clear(); _location.clear();
        _country.clear(); _website.clear(); _hours.clear();
        _rate.clear(); _jobDesc.clear(); _currency.text = 'TND';
        _school.clear(); _degree.clear(); _field.clear();
        _studyLocation.clear(); _studyCountry.clear();
        _studyDesc.clear(); _currentlyStudying = false;
      }
    });
  }

  Future<void> _save() async {
    if (_saving) return;
    setState(() { _saving = true; _error = null; });
    try {
      final repo = ref.read(profileItemsRepositoryProvider);
      final data = ref.read(myProfileFullProvider).valueOrNull;
      final roles = ref.read(rolesDataProvider).valueOrNull;
      if (data == null || roles == null) throw 'Not ready';
      final currentExp = data.experiences.where((e) => e.isPrimary).toList();
      final currentEdu = data.education.where((e) => e.isPrimary).toList();
      final isEntity = roles.category == 'entity';

      if (isEntity) {
        final body = <String, dynamic>{};
        if (_company.text.trim().isNotEmpty) body['companyName'] = _company.text.trim();
        if (_location.text.trim().isNotEmpty) body['location'] = _location.text.trim();
        if (_country.text.trim().isNotEmpty) body['country'] = _country.text.trim();
        if (_website.text.trim().isNotEmpty) body['companyWebsite'] = _website.text.trim();
        if (_hours.text.trim().isNotEmpty) body['hoursPerWeek'] = int.tryParse(_hours.text.trim());
        if (_jobDesc.text.trim().isNotEmpty) body['description'] = _jobDesc.text.trim();
        if (currentExp.isNotEmpty) await repo.updateExperience(currentExp.first.id, body);
      } else if (_pendingRole == 'personal_use') {
        await ref.read(rolesRepositoryProvider).set('personal_use');
      } else if (_isJobRole(_pendingRole)) {
        final body = <String, dynamic>{
          'jobTitle': _jobTitle.text.trim(),
          'companyName': _company.text.trim(),
          'role': _pendingRole,
          'isPrimary': true,
        };
        if (_location.text.trim().isNotEmpty) body['location'] = _location.text.trim();
        if (_country.text.trim().isNotEmpty) body['country'] = _country.text.trim();
        if (_website.text.trim().isNotEmpty) body['companyWebsite'] = _website.text.trim();
        if (_hours.text.trim().isNotEmpty) body['hoursPerWeek'] = int.tryParse(_hours.text.trim());
        if (_rate.text.trim().isNotEmpty) body['hourlyRate'] = double.tryParse(_rate.text.trim());
        if (_currency.text.trim().isNotEmpty) body['currency'] = _currency.text.trim().toUpperCase();
        if (_jobDesc.text.trim().isNotEmpty) body['description'] = _jobDesc.text.trim();
        if (currentExp.isNotEmpty) {
          await repo.updateExperience(currentExp.first.id, body);
        } else {
          await repo.createExperience(body);
        }
      } else if (_isStudyRole(_pendingRole)) {
        final body = <String, dynamic>{
          'school': _school.text.trim(),
          'isPrimary': true,
          'currentlyStudying': _currentlyStudying,
        };
        if (_degree.text.trim().isNotEmpty) body['degree'] = _degree.text.trim();
        if (_field.text.trim().isNotEmpty) body['fieldOfStudy'] = _field.text.trim();
        if (_studyLocation.text.trim().isNotEmpty) body['location'] = _studyLocation.text.trim();
        if (_studyCountry.text.trim().isNotEmpty) body['country'] = _studyCountry.text.trim();
        if (_studyDesc.text.trim().isNotEmpty) body['description'] = _studyDesc.text.trim();
        if (currentEdu.isNotEmpty && currentExp.isEmpty) {
          await repo.updateEducation(currentEdu.first.id, body);
        } else {
          await repo.createEducation(body);
        }
      }

      ref.invalidate(myProfileFullProvider);
      ref.invalidate(experiencesProvider);
      ref.invalidate(educationProvider);
      ref.invalidate(rolesDataProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Saved')));
        Navigator.of(context).pop();
      }
    } catch (e) {
      String msg = 'Save failed. Try again.';
      if (e is DioException && e.response?.data is Map) {
        final m = (e.response!.data as Map)['message'];
        if (m is String && m.isNotEmpty) msg = m;
      } else if (e is String) { msg = e; }
      if (mounted) setState(() => _error = msg);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final dataAsync = ref.watch(myProfileFullProvider);
    final rolesAsync = ref.watch(rolesDataProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Current state'),
        actions: [
          TextButton(
            onPressed: _saving ? null : _save,
            child: _saving
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : const Text('Save'),
          ),
        ],
      ),
      body: dataAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => const Center(child: Text('Error: 819')),
        data: (data) {
          return rolesAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => const Center(child: Text('Error: 819')),
            data: (roles) {
              _seed(data, roles);
              final isEntity = roles.category == 'entity';
              final isJob = _isJobRole(_pendingRole);
              final isStudy = _isStudyRole(_pendingRole);
              final isPersonalUse = _pendingRole == 'personal_use';

              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (isEntity)
                    Card(
                      color: theme.colorScheme.errorContainer,
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          children: [
                            Icon(Icons.lock_outline, color: theme.colorScheme.onErrorContainer),
                            const SizedBox(width: 8),
                            Expanded(child: Text('Entity account type is locked.', style: TextStyle(color: theme.colorScheme.onErrorContainer))),
                          ],
                        ),
                      ),
                    )
                  else
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: roles.catalog.map((r) => ChoiceChip(
                        label: Text(r.label),
                        selected: _pendingRole == r.value,
                        onSelected: (_) => _pickRole(r.value),
                      )).toList(),
                    ),
                  const SizedBox(height: 16),

                  if (isJob) ...[
                    TextField(controller: _jobTitle, decoration: const InputDecoration(labelText: 'Job title', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _company, decoration: const InputDecoration(labelText: 'Company name', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _location, decoration: const InputDecoration(labelText: 'Location', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _country, decoration: const InputDecoration(labelText: 'Country (ISO)', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _website, decoration: const InputDecoration(labelText: 'Company website', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _hours, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Hours per week', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    Row(children: [
                      Expanded(flex: 2, child: TextField(controller: _rate, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Hourly rate', border: OutlineInputBorder()))),
                      const SizedBox(width: 8),
                      Expanded(child: TextField(controller: _currency, decoration: const InputDecoration(labelText: 'Currency', border: OutlineInputBorder()))),
                    ]),
                    const SizedBox(height: 12),
                    TextField(controller: _jobDesc, maxLines: 3, decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder())),
                  ] else if (isStudy) ...[
                    TextField(controller: _school, decoration: const InputDecoration(labelText: 'School', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _degree, decoration: const InputDecoration(labelText: 'Degree', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _field, decoration: const InputDecoration(labelText: 'Field of study', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _studyLocation, decoration: const InputDecoration(labelText: 'Location', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _studyCountry, decoration: const InputDecoration(labelText: 'Country (ISO)', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    SwitchListTile(
                      title: const Text('I currently study here'),
                      value: _currentlyStudying,
                      onChanged: (v) => setState(() => _currentlyStudying = v),
                    ),
                    const SizedBox(height: 12),
                    TextField(controller: _studyDesc, maxLines: 3, decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder())),
                  ] else if (isPersonalUse) ...[
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Text('No current job or study. Tap a role above to start.'),
                    ),
                  ] else if (isEntity) ...[
                    TextField(controller: _company, decoration: const InputDecoration(labelText: 'Entity name', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _location, decoration: const InputDecoration(labelText: 'Location', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _country, decoration: const InputDecoration(labelText: 'Country (ISO)', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _website, decoration: const InputDecoration(labelText: 'Website', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _hours, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Hours per week', border: OutlineInputBorder())),
                    const SizedBox(height: 12),
                    TextField(controller: _jobDesc, maxLines: 3, decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder())),
                  ],

                  if (_error != null) ...[
                    const SizedBox(height: 12),
                    Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
                  ],

                  const SizedBox(height: 24),
                  FilledButton(
                    onPressed: _saving ? null : _save,
                    style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
                    child: _saving
                        ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Text('Save'),
                  ),

                  if (!isEntity) ...[
                    const SizedBox(height: 24),
                    const Divider(),
                    const SizedBox(height: 8),
                    Text('Add secondary entries', style: theme.textTheme.titleSmall),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ExperienceListPage())),
                            icon: const Icon(Icons.work_outline, size: 16),
                            label: const Text('Add job'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const EducationListPage())),
                            icon: const Icon(Icons.school_outlined, size: 16),
                            label: const Text('Add study'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              );
            },
          );
        },
      ),
    );
  }
}
