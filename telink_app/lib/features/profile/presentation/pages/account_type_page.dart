import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/roles_repository.dart';
import '../providers/profile_providers.dart';

class AccountTypePage extends ConsumerStatefulWidget {
  const AccountTypePage({super.key});
  @override
  ConsumerState<AccountTypePage> createState() => _AccountTypePageState();
}

class _AccountTypePageState extends ConsumerState<AccountTypePage> {
  bool _loading = true;
  bool _saving = false;
  String? _error;
  RolesData? _data;
  final Set<String> _selected = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final data = await ref.read(rolesRepositoryProvider).get();
      setState(() {
        _data = data;
        _selected
          ..clear()
          ..addAll(data.current);
        _loading = false;
      });
    } catch (e) {
      setState(() { _error = 'Failed to load: $e'; _loading = false; });
    }
  }

  Future<void> _save() async {
    if (_selected.isEmpty) {
      setState(() => _error = 'Pick at least one role');
      return;
    }
    setState(() { _saving = true; _error = null; });
    try {
      final updated =
          await ref.read(rolesRepositoryProvider).set(_selected.toList());
      ref.invalidate(myProfileFullProvider);
      ref.invalidate(myProfileProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Saved')),
      );
      setState(() { _data = updated; _saving = false; });
    } catch (e) {
      String msg = 'Save failed. Try again.';
      if (e is DioException && e.response?.data is Map) {
        final m = (e.response!.data as Map)['message'];
        if (m is String && m.isNotEmpty) msg = m;
      }
      setState(() { _error = msg; _saving = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final locked = _data?.locked ?? false;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Account type'),
        actions: [
          TextButton(
            onPressed: _loading || _saving || locked ? null : _save,
            child: _saving
                ? const SizedBox(
                    width: 18, height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2))
                : const Text('Save'),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (locked)
                  Card(
                    color: theme.colorScheme.errorContainer,
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Row(
                        children: [
                          Icon(Icons.lock_outline,
                              color: theme.colorScheme.onErrorContainer),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'This account represents an entity. Roles are locked and cannot be changed.',
                              style: TextStyle(
                                  color: theme.colorScheme.onErrorContainer),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (locked) const SizedBox(height: 12),
                Text('Choose your role(s)',
                    style: theme.textTheme.titleMedium),
                const SizedBox(height: 4),
                Text(
                  'You can pick multiple. Entity roles lock the account permanently.',
                  style: theme.textTheme.bodySmall,
                ),
                const SizedBox(height: 12),
                ...((_data?.catalog ?? []).map((r) => CheckboxListTile(
                      value: _selected.contains(r.value),
                      onChanged: locked
                          ? null
                          : (v) {
                              setState(() {
                                if (v == true) {
                                  _selected.add(r.value);
                                } else {
                                  _selected.remove(r.value);
                                }
                              });
                            },
                      title: Text(r.label),
                      subtitle: Text(
                          r.category == 'entity' ? 'Entity' : 'Personal'),
                      secondary: Icon(
                          r.category == 'entity'
                              ? Icons.business_outlined
                              : Icons.person_outline),
                    ))),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(_error!,
                      style: TextStyle(color: theme.colorScheme.error)),
                ],
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: _loading || _saving || locked ? null : _save,
                  style: FilledButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 16)),
                  child: _saving
                      ? const SizedBox(
                          width: 20, height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2))
                      : const Text('Save'),
                ),
              ],
            ),
    );
  }
}