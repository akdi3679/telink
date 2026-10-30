/// Full editor for personal information + medical + inline associated names.
library;

import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/profile_lists.dart';
import '../providers/profile_lists_providers.dart';
import '../providers/profile_providers.dart';
import '../stepup_actions.dart';

class PersonalInfoEditPage extends ConsumerStatefulWidget {
  const PersonalInfoEditPage({super.key});

  @override
  ConsumerState<PersonalInfoEditPage> createState() =>
      _PersonalInfoEditPageState();
}

class _PersonalInfoEditPageState extends ConsumerState<PersonalInfoEditPage> {
  final _formKey = GlobalKey<FormState>();
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _headline = TextEditingController();
  final _bio = TextEditingController();
  final _city = TextEditingController();
  final _country = TextEditingController();
  final _address = TextEditingController();
  final _dateOfBirth = TextEditingController();

  String? _sexe;

  final _username = TextEditingController();
  Timer? _usernameDebounce;
  bool? _usernameAvailable;
  bool _usernameChecking = false;

  bool _medicalUnlocked = false;
  bool _medicalLoading = false;
  final _blood = TextEditingController();
  final _weight = TextEditingController();
  final _height = TextEditingController();
  final _emergencyName = TextEditingController();
  final _emergencyPhone = TextEditingController();
  final _emergencyRelation = TextEditingController();
  final _allergies = TextEditingController();
  final _problem = TextEditingController();
  final _treatment = TextEditingController();
  final _note = TextEditingController();
  bool _organDonor = false;
  bool _visBlood = true;
  bool _visWeight = false;
  bool _visHeight = false;
  bool _visAllergies = false;
  bool _visEmergencyName = false;
  bool _visEmergencyPhone = false;
  bool _visEmergencyRelation = false;
  bool _visOrganDonor = false;

  bool _saving = false;
  bool _seeded = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [
      _firstName, _lastName, _headline, _bio, _city, _country,
      _address, _dateOfBirth, _blood, _weight, _height,
      _emergencyName, _emergencyPhone, _emergencyRelation,
      _allergies, _problem, _treatment, _note,
    ]) {
      c.dispose();
    }
    _username.dispose();
    _usernameDebounce?.cancel();
    super.dispose();
  }

  void _seed() {
    if (_seeded) return;
    final data = ref.read(myProfileFullProvider).valueOrNull;
    if (data == null) return;
    final p = data.profile;
    if (p == null) return;
    _firstName.text = p.firstName;
    _lastName.text = p.lastName;
    _headline.text = p.headline ?? '';
    _bio.text = p.bio ?? '';
    _city.text = p.city ?? '';
    _country.text = p.country ?? '';
    _address.text = p.address ?? '';
    _dateOfBirth.text = p.dateOfBirth?.toString().split(' ').first ?? '';
    _sexe = p.sexe;
    _username.text = p.username ?? '';
    _seeded = true;
  }

  String? _usernameFormatError;

  String? _usernameHelper() {
    if (_usernameFormatError != null) return _usernameFormatError;
    if (_usernameChecking) return 'Checking...';
    if (_usernameAvailable == true) return '✓ Available';
    if (_usernameAvailable == false) return '✗ Not available';
    if (_username.text.trim().isEmpty) {
      return 'Optional. Leave blank to hide the @ handle.';
    }
    return '3-30 chars, lowercase, a-z 0-9 _';
  }

  void _onUsernameChanged(String raw) {
    _usernameDebounce?.cancel();
    final t = raw.trim().toLowerCase();
    if (t.isEmpty) {
      setState(() {
        _usernameAvailable = null;
        _usernameChecking = false;
        _usernameFormatError = null;
      });
      return;
    }
    String? formatError;
    if (t.length < 3) {
      formatError = 'Too short (min 3)';
    } else if (t.length > 30) {
      formatError = 'Too long (max 30)';
    } else if (!RegExp(r'^[a-z0-9_]+$').hasMatch(t)) {
      formatError = 'Only a-z, 0-9, _';
    }
    if (formatError != null) {
      setState(() {
        _usernameFormatError = formatError;
        _usernameAvailable = null;
        _usernameChecking = false;
      });
      return;
    }
    final current =
        ref.read(myProfileFullProvider).valueOrNull?.profile?.username ?? '';
    if (t == current) {
      setState(() {
        _usernameFormatError = null;
        _usernameAvailable = true;
        _usernameChecking = false;
      });
      return;
    }
    setState(() {
      _usernameFormatError = null;
      _usernameChecking = true;
      _usernameAvailable = null;
    });
    _usernameDebounce = Timer(const Duration(milliseconds: 500), () async {
      if (!mounted) return;
      try {
        final avail =
            await ref.read(profileRepositoryProvider).checkUsernameAvailable(t);
        if (!mounted) return;
        setState(() {
          _usernameAvailable = avail;
          _usernameChecking = false;
        });
      } catch (_) {
        if (!mounted) return;
        setState(() { _usernameChecking = false; });
      }
    });
  }
  Future<void> _unlockMedical() async {
    final ok = await requireStepUp(context, ref);
    if (!ok || !mounted) return;

    setState(() => _medicalLoading = true);
    try {
      final medical =
          await ref.read(profileItemsRepositoryProvider).getMedical();
      if (!mounted) return;
      _blood.text = medical.blood ?? '';
      _weight.text = medical.weight ?? '';
      _height.text = medical.height ?? '';
      _emergencyName.text = medical.emergencyContactName ?? '';
      _emergencyPhone.text = medical.emergencyContactPhone ?? '';
      _emergencyRelation.text = medical.emergencyContactRelation ?? '';
      _allergies.text = medical.allergies ?? '';
      _problem.text = medical.problem ?? '';
      _treatment.text = medical.treatment ?? '';
      _note.text = medical.note ?? '';
      _organDonor = medical.organDonor;
      _visBlood = (medical.visibility['blood'] ?? 'public') == 'public';
      _visWeight = (medical.visibility['weight'] ?? 'private') == 'public';
      _visHeight = (medical.visibility['height'] ?? 'private') == 'public';
      _visAllergies = (medical.visibility['allergies'] ?? 'private') == 'public';
      _visEmergencyName = (medical.visibility['emergencyName'] ?? 'private') == 'public';
      _visEmergencyPhone = (medical.visibility['emergencyPhone'] ?? 'private') == 'public';
      _visEmergencyRelation = (medical.visibility['emergencyRelation'] ?? 'private') == 'public';
      _visOrganDonor = (medical.visibility['organDonor'] ?? 'private') == 'public';
      setState(() {
        _medicalUnlocked = true;
        _medicalLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _medicalLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not load medical: $e')),
      );
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    final originalUsername = ref.read(myProfileFullProvider).valueOrNull?.profile?.username ?? '';
    final newUsername = _username.text.trim();
    if (newUsername.isNotEmpty && _usernameFormatError != null) {
      setState(() => _error = 'Fix username: $_usernameFormatError');
      return;
    }
    if (newUsername.isNotEmpty &&
        newUsername != originalUsername &&
        _usernameAvailable != true) {
      setState(() => _error = _usernameAvailable == false
          ? 'Username "@$newUsername" is not available'
          : 'Please wait for the username check to finish');
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final patch = <String, dynamic>{
        'firstName': _firstName.text.trim(),
        'lastName': _lastName.text.trim(),
        'headline': _headline.text.trim(),
        'bio': _bio.text.trim(),
        'city': _city.text.trim(),
        'country': _country.text.trim(),
        'address': _address.text.trim(),
        if (_dateOfBirth.text.trim().isNotEmpty)
          'dateOfBirth': _dateOfBirth.text.trim(),
        if (_sexe != null) 'sexe': _sexe,
        if (newUsername != originalUsername)
          'username': newUsername.isEmpty ? null : newUsername,
      };
      await ref.read(profileRepositoryProvider).update(patch);

      if (_medicalUnlocked) {
        await ref.read(profileItemsRepositoryProvider).upsertMedical({
          'blood': _blood.text.trim(),
          'weight': _weight.text.trim(),
          'height': _height.text.trim(),
          'emergencyContactName': _emergencyName.text.trim(),
          'emergencyContactPhone': _emergencyPhone.text.trim(),
          'emergencyContactRelation': _emergencyRelation.text.trim(),
          'allergies': _allergies.text.trim(),
          'problem': _problem.text.trim(),
          'treatment': _treatment.text.trim(),
          'note': _note.text.trim(),
          'organDonor': _organDonor,
          'visibility': {
            'blood': _visBlood ? 'public' : 'private',
            'weight': _visWeight ? 'public' : 'private',
            'height': _visHeight ? 'public' : 'private',
            'allergies': _visAllergies ? 'public' : 'private',
            'emergencyName': _visEmergencyName ? 'public' : 'private',
            'emergencyPhone': _visEmergencyPhone ? 'public' : 'private',
            'emergencyRelation': _visEmergencyRelation ? 'public' : 'private',
            'organDonor': _visOrganDonor ? 'public' : 'private',
          },
        });
      }

      ref.invalidate(myProfileProvider);
      ref.invalidate(myProfileFullProvider);
      ref.invalidate(myCompletionProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Saved')),
      );
      Navigator.of(context).pop();
    } catch (e) {
      String msg = 'Save failed. Try again.';
      if (e is DioException) {
        final data = e.response?.data;
        if (data is Map && data['message'] is String) {
          final m = (data['message'] as String).trim();
          if (m.isNotEmpty) msg = m;
        } else if (e.response?.statusCode == 409) {
          msg = 'Conflict. Try a different value.';
        }
      }
      if (mounted) setState(() => _error = msg);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(myProfileFullProvider);
    _seed();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Edit personal info'),
        actions: [
          TextButton(
            onPressed: _saving ? null : _save,
            child: _saving
                ? const SizedBox(
                    width: 18, height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2))
                : const Text('Save'),
          ),
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextField(
              controller: _firstName,
              decoration: const InputDecoration(
                labelText: 'First name', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _lastName,
              decoration: const InputDecoration(
                labelText: 'Last name', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _username,
              maxLength: 30,
              inputFormatters: [
                FilteringTextInputFormatter.allow(RegExp(r'[a-z0-9_]')),
              ],
              decoration: InputDecoration(
                labelText: 'Username',
                hintText: 'your_handle',
                prefixText: '@',
                border: const OutlineInputBorder(),
                counterText: '',
                helperText: _usernameHelper(),
                helperStyle: TextStyle(
                  color: (_usernameAvailable == true && _usernameFormatError == null)
                      ? Colors.green
                      : (_usernameFormatError != null ||
                              _usernameAvailable == false)
                          ? Colors.red
                          : Colors.grey,
                  fontSize: 12,
                ),
              ),
              onChanged: _onUsernameChanged,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _headline,
              maxLength: 120,
              decoration: const InputDecoration(
                labelText: 'Headline', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _bio,
              maxLines: 3,
              maxLength: 500,
              decoration: const InputDecoration(
                labelText: 'Bio', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: _sexe,
              decoration: const InputDecoration(
                labelText: 'Sexe', border: OutlineInputBorder(),
              ),
              items: const [
                DropdownMenuItem(value: null, child: Text('Not set')),
                DropdownMenuItem(value: 'male', child: Text('Male')),
                DropdownMenuItem(value: 'female', child: Text('Female')),
                DropdownMenuItem(value: 'other', child: Text('Other')),
                DropdownMenuItem(
                    value: 'prefer_not_to_say',
                    child: Text('Prefer not to say')),
              ],
              onChanged: (v) => setState(() => _sexe = v),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _dateOfBirth,
              decoration: const InputDecoration(
                labelText: 'Date of birth (YYYY-MM-DD)',
                border: OutlineInputBorder(),
                hintText: '1990-05-15',
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _city,
              decoration: const InputDecoration(
                labelText: 'City', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _country,
              decoration: const InputDecoration(
                labelText: 'Country', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _address,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'Address', border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 20),
            Text('Also known as',
                style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            Text(
              'Nicknames, maiden name, transliteration. The first one is '
              'shown under your main name. Saves on add/delete immediately.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 8),
            const _AssociatedNamesInlineEditor(),
            const SizedBox(height: 20),
            Row(
              children: [
                Icon(Icons.lock_outline,
                    size: 18,
                    color: Theme.of(context).colorScheme.onSurfaceVariant),
                const SizedBox(width: 6),
                Expanded(
                  child: Text('Medical (private)',
                      style: Theme.of(context).textTheme.titleMedium),
                ),
              ],
            ),
            const SizedBox(height: 6),
            if (!_medicalUnlocked)
              Card(
                child: ListTile(
                  leading: const Icon(Icons.shield_outlined),
                  title: const Text('Unlock to view or edit'),
                  subtitle: const Text(
                    'Requires step-up verification. Values are encrypted '
                    'server-side.',
                  ),
                  trailing: _medicalLoading
                      ? const SizedBox(
                          width: 20, height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2))
                      : const Icon(Icons.chevron_right),
                  onTap: _medicalLoading ? null : _unlockMedical,
                ),
              )
            else ...[
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text(
                  'Tap the icon next to a field to choose whether others can see it. '
                  'Blood type defaults to public; everything else is private.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
              Row(children: [
                Expanded(child: TextField(
                  controller: _blood,
                  decoration: const InputDecoration(
                    labelText: 'Blood type (e.g. O+)',
                    border: OutlineInputBorder(),
                  ),
                )),
                const SizedBox(width: 4),
                _VisibilityToggle(isPublic: _visBlood,
                    onChanged: (v) => setState(() => _visBlood = v)),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: Row(children: [
                  Expanded(child: TextField(
                    controller: _weight,
                    decoration: const InputDecoration(
                      labelText: 'Weight (kg)', border: OutlineInputBorder(),
                    ),
                  )),
                  _VisibilityToggle(isPublic: _visWeight,
                      onChanged: (v) => setState(() => _visWeight = v)),
                ])),
                const SizedBox(width: 12),
                Expanded(child: Row(children: [
                  Expanded(child: TextField(
                    controller: _height,
                    decoration: const InputDecoration(
                      labelText: 'Height (cm)', border: OutlineInputBorder(),
                    ),
                  )),
                  _VisibilityToggle(isPublic: _visHeight,
                      onChanged: (v) => setState(() => _visHeight = v)),
                ])),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(
                  controller: _allergies,
                  decoration: const InputDecoration(
                    labelText: 'Allergies', border: OutlineInputBorder(),
                  ),
                )),
                const SizedBox(width: 4),
                _VisibilityToggle(isPublic: _visAllergies,
                    onChanged: (v) => setState(() => _visAllergies = v)),
              ]),
              const SizedBox(height: 12),
              TextField(
                controller: _problem,
                decoration: const InputDecoration(
                  labelText: 'Conditions', border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _treatment,
                decoration: const InputDecoration(
                  labelText: 'Treatments', border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _note,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Notes', border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(
                  controller: _emergencyName,
                  decoration: const InputDecoration(
                    labelText: 'Emergency contact name',
                    border: OutlineInputBorder(),
                  ),
                )),
                const SizedBox(width: 4),
                _VisibilityToggle(isPublic: _visEmergencyName,
                    onChanged: (v) => setState(() => _visEmergencyName = v)),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(
                  controller: _emergencyPhone,
                  decoration: const InputDecoration(
                    labelText: 'Emergency contact phone',
                    border: OutlineInputBorder(),
                  ),
                )),
                const SizedBox(width: 4),
                _VisibilityToggle(isPublic: _visEmergencyPhone,
                    onChanged: (v) => setState(() => _visEmergencyPhone = v)),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(
                  controller: _emergencyRelation,
                  decoration: const InputDecoration(
                    labelText: 'Relation (e.g. Brother)',
                    border: OutlineInputBorder(),
                  ),
                )),
                const SizedBox(width: 4),
                _VisibilityToggle(isPublic: _visEmergencyRelation,
                    onChanged: (v) => setState(() => _visEmergencyRelation = v)),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(
                  child: SwitchListTile(
                    title: const Text('Organ donor'),
                    value: _organDonor,
                    onChanged: (v) => setState(() => _organDonor = v),
                  ),
                ),
                _VisibilityToggle(isPublic: _visOrganDonor,
                    onChanged: (v) => setState(() => _visOrganDonor = v)),
              ]),
            ],
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!,
                  style: TextStyle(
                      color: Theme.of(context).colorScheme.error)),
            ],
            const SizedBox(height: 24),
            FilledButton(
              onPressed: _saving ? null : _save,
              style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16)),
              child: _saving
                  ? const SizedBox(
                      height: 20, width: 20,
                      child: CircularProgressIndicator(strokeWidth: 2))
                  : const Text('Save'),
            ),
          ],
        ),
      ),
    );
  }
}

/// Inline associated-names editor. List + add row. Each mutation saves
/// immediately and refreshes the provider.
class _AssociatedNamesInlineEditor extends ConsumerStatefulWidget {
  const _AssociatedNamesInlineEditor();

  @override
  ConsumerState<_AssociatedNamesInlineEditor> createState() =>
      _AssociatedNamesInlineEditorState();
}

class _AssociatedNamesInlineEditorState
    extends ConsumerState<_AssociatedNamesInlineEditor> {
  final _label = TextEditingController();
  final _value = TextEditingController();
  bool _adding = false;

  @override
  void dispose() {
    _label.dispose();
    _value.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    final label = _label.text.trim();
    final value = _value.text.trim();
    if (label.isEmpty || value.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Both label and name are required.')),
      );
      return;
    }
    setState(() => _adding = true);
    try {
      await ref.read(profileItemsRepositoryProvider).createAssociatedName({
        'label': label,
        'value': value,
      });
      _label.clear();
      _value.clear();
      ref.invalidate(associatedNamesProvider);
      ref.invalidate(myProfileFullProvider);
      ref.invalidate(myCompletionProvider);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _adding = false);
    }
  }

  Future<void> _delete(AssociatedName n) async {
    try {
      await ref
          .read(profileItemsRepositoryProvider)
          .deleteAssociatedName(n.id);
      ref.invalidate(associatedNamesProvider);
      ref.invalidate(myProfileFullProvider);
      ref.invalidate(myCompletionProvider);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(associatedNamesProvider);
    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.symmetric(vertical: 8),
        child: LinearProgressIndicator(minHeight: 2),
      ),
      error: (e, _) => Text('Error: $e'),
      data: (names) => Column(
        children: [
          for (final n in names)
            ListTile(
              contentPadding: EdgeInsets.zero,
              dense: true,
              leading: const Icon(Icons.badge_outlined, size: 18),
              title: Text(n.value),
              subtitle: Text(n.label),
              trailing: IconButton(
                icon: const Icon(Icons.delete_outline, size: 18),
                onPressed: () => _delete(n),
              ),
            ),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                flex: 2,
                child: TextField(
                  controller: _label,
                  decoration: const InputDecoration(
                    labelText: 'Label',
                    hintText: 'Nickname',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 3,
                child: TextField(
                  controller: _value,
                  decoration: const InputDecoration(
                    labelText: 'Name',
                    hintText: 'Sam',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              IconButton(
                icon: _adding
                    ? const SizedBox(
                        width: 18, height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.add),
                onPressed: _adding ? null : _add,
              ),
            ],
          ),
        ],
      ),
    );
  }
}
class _VisibilityToggle extends StatelessWidget {
  final bool isPublic;
  final ValueChanged<bool> onChanged;
  const _VisibilityToggle({required this.isPublic, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    final color = isPublic
        ? Theme.of(context).colorScheme.primary
        : Theme.of(context).colorScheme.onSurfaceVariant;
    return IconButton(
      tooltip: isPublic
          ? 'Public - visible on your profile'
          : 'Private - only you can see this',
      icon: Icon(
        isPublic ? Icons.public : Icons.lock_outline,
        size: 20,
        color: color,
      ),
      onPressed: () => onChanged(!isPublic),
    );
  }
}