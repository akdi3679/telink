/// Call & SMS preferences — in-app sound settings.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/profile_providers.dart';

class CallSmsPrefsPage extends ConsumerStatefulWidget {
  const CallSmsPrefsPage({super.key});

  @override
  ConsumerState<CallSmsPrefsPage> createState() => _CallSmsPrefsPageState();
}

class _CallSmsPrefsPageState extends ConsumerState<CallSmsPrefsPage> {
  final _callSound = TextEditingController();
  final _smsSound = TextEditingController();
  final _customRingtone = TextEditingController();
  final _customSmsTone = TextEditingController();
  bool _instantMessage = true;

  bool _loading = true;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _callSound.dispose();
    _smsSound.dispose();
    _customRingtone.dispose();
    _customSmsTone.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final prefs = await ref.read(profileItemsRepositoryProvider).getCallSms();
      if (!mounted) return;
      _callSound.text = prefs.callSound ?? '';
      _smsSound.text = prefs.smsSound ?? '';
      _customRingtone.text = prefs.customRingtone ?? '';
      _customSmsTone.text = prefs.customSmsTone ?? '';
      _instantMessage = prefs.instantMessage;
      setState(() => _loading = false);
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
      await ref.read(profileItemsRepositoryProvider).upsertCallSms({
        'callSound': _callSound.text.trim(),
        'smsSound': _smsSound.text.trim(),
        'customRingtone': _customRingtone.text.trim(),
        'customSmsTone': _customSmsTone.text.trim(),
        'instantMessage': _instantMessage,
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
        title: const Text('Call & SMS'),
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
                Text('Sounds', style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                _TextField(
                  controller: _callSound,
                  label: 'Call sound',
                  hint: 'e.g. chime',
                ),
                const SizedBox(height: 12),
                _TextField(
                  controller: _smsSound,
                  label: 'SMS sound',
                  hint: 'e.g. pop',
                ),
                const SizedBox(height: 20),
                Text('Custom tones', style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                _TextField(
                  controller: _customRingtone,
                  label: 'Custom ringtone URL',
                  hint: 'https://...',
                ),
                const SizedBox(height: 12),
                _TextField(
                  controller: _customSmsTone,
                  label: 'Custom SMS tone URL',
                  hint: 'https://...',
                ),
                const SizedBox(height: 20),
                Text('Messaging', style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                SwitchListTile(
                  title: const Text('Instant message'),
                  subtitle: const Text(
                    'Show new messages immediately as they arrive',
                  ),
                  value: _instantMessage,
                  onChanged: (v) => setState(() => _instantMessage = v),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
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

class _TextField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String? hint;
  const _TextField({
    required this.controller,
    required this.label,
    this.hint,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        border: const OutlineInputBorder(),
      ),
    );
  }
}