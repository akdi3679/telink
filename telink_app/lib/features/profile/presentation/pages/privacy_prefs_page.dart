/// Privacy preferences — 5 visibility toggles + 2 audience dropdowns.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/profile_providers.dart';

class PrivacyPrefsPage extends ConsumerStatefulWidget {
  const PrivacyPrefsPage({super.key});

  @override
  ConsumerState<PrivacyPrefsPage> createState() => _PrivacyPrefsPageState();
}

class _PrivacyPrefsPageState extends ConsumerState<PrivacyPrefsPage> {
  bool _showPhone = true;
  bool _showEmail = true;
  bool _showLocation = true;
  bool _showOnlineStatus = true;
  bool _showVisitorCount = true;
  String _allowMessagesFrom = 'everyone';
  String _allowFollowsFrom = 'everyone';

  bool _loading = true;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final prefs = await ref.read(profileItemsRepositoryProvider).getPrivacy();
      if (!mounted) return;
      setState(() {
        _showPhone = prefs.showPhone;
        _showEmail = prefs.showEmail;
        _showLocation = prefs.showLocation;
        _showOnlineStatus = prefs.showOnlineStatus;
        _showVisitorCount = prefs.showVisitorCount;
        _allowMessagesFrom = prefs.allowMessagesFrom;
        _allowFollowsFrom = prefs.allowFollowsFrom;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Could not load preferences: $e';
        _loading = false;
      });
    }
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await ref.read(profileItemsRepositoryProvider).upsertPrivacy({
        'showPhone': _showPhone,
        'showEmail': _showEmail,
        'showLocation': _showLocation,
        'showOnlineStatus': _showOnlineStatus,
        'showVisitorCount': _showVisitorCount,
        'allowMessagesFrom': _allowMessagesFrom,
        'allowFollowsFrom': _allowFollowsFrom,
      });
      ref.invalidate(myProfileFullProvider);
      ref.invalidate(myCompletionProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Saved')),
      );
      Navigator.of(context).pop();
    } catch (e) {
      setState(() => _error = 'Save failed: $e');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Privacy'),
        actions: [
          TextButton(
            onPressed: _loading || _saving ? null : _save,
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
                Text('What others see',
                    style: theme.textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                SwitchListTile(
                  title: const Text('Phone number'),
                  value: _showPhone,
                  onChanged: (v) => setState(() => _showPhone = v),
                ),
                SwitchListTile(
                  title: const Text('Email address'),
                  value: _showEmail,
                  onChanged: (v) => setState(() => _showEmail = v),
                ),
                SwitchListTile(
                  title: const Text('Location'),
                  subtitle: const Text('City, country, address'),
                  value: _showLocation,
                  onChanged: (v) => setState(() => _showLocation = v),
                ),
                SwitchListTile(
                  title: const Text('Online status'),
                  value: _showOnlineStatus,
                  onChanged: (v) => setState(() => _showOnlineStatus = v),
                ),
                SwitchListTile(
                  title: const Text('Visitor count'),
                  value: _showVisitorCount,
                  onChanged: (v) => setState(() => _showVisitorCount = v),
                ),
                const SizedBox(height: 20),
                Text('Who can reach you',
                    style: theme.textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                _Dropdown(
                  label: 'Messages from',
                  value: _allowMessagesFrom,
                  onChanged: (v) => setState(() => _allowMessagesFrom = v),
                ),
                const SizedBox(height: 12),
                _Dropdown(
                  label: 'Follows from',
                  value: _allowFollowsFrom,
                  onChanged: (v) => setState(() => _allowFollowsFrom = v),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(_error!,
                      style: TextStyle(color: theme.colorScheme.error)),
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
    );
  }
}

class _Dropdown extends StatelessWidget {
  final String label;
  final String value;
  final ValueChanged<String> onChanged;
  const _Dropdown({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return DropdownButtonFormField<String>(
      initialValue: value,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
      items: const [
        DropdownMenuItem(value: 'everyone', child: Text('Everyone')),
        DropdownMenuItem(value: 'connections', child: Text('Connections only')),
        DropdownMenuItem(value: 'nobody', child: Text('Nobody')),
      ],
      onChanged: (v) {
        if (v != null) onChanged(v);
      },
    );
  }
}