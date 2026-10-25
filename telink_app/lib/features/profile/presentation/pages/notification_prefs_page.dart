/// Notification preferences — 8 toggles in 2 groups.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/profile_providers.dart';

class NotificationPrefsPage extends ConsumerStatefulWidget {
  const NotificationPrefsPage({super.key});

  @override
  ConsumerState<NotificationPrefsPage> createState() =>
      _NotificationPrefsPageState();
}

class _NotificationPrefsPageState
    extends ConsumerState<NotificationPrefsPage> {
  bool _push = true;
  bool _email = true;
  bool _inApp = true;
  bool _newFollower = true;
  bool _newMessage = true;
  bool _newComment = true;
  bool _jobAlerts = true;
  bool _newsDigest = true;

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
      final prefs =
          await ref.read(profileItemsRepositoryProvider).getNotifications();
      if (!mounted) return;
      setState(() {
        _push = prefs.pushEnabled;
        _email = prefs.emailEnabled;
        _inApp = prefs.inAppEnabled;
        _newFollower = prefs.newFollower;
        _newMessage = prefs.newMessage;
        _newComment = prefs.newComment;
        _jobAlerts = prefs.jobAlerts;
        _newsDigest = prefs.newsDigest;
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
      await ref.read(profileItemsRepositoryProvider).upsertNotifications({
        'pushEnabled': _push,
        'emailEnabled': _email,
        'inAppEnabled': _inApp,
        'newFollower': _newFollower,
        'newMessage': _newMessage,
        'newComment': _newComment,
        'jobAlerts': _jobAlerts,
        'newsDigest': _newsDigest,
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
        title: const Text('Notifications'),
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
                Text('Delivery',
                    style: theme.textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                SwitchListTile(
                  title: const Text('Push notifications'),
                  subtitle: const Text('To this device'),
                  value: _push,
                  onChanged: (v) => setState(() => _push = v),
                ),
                SwitchListTile(
                  title: const Text('Email notifications'),
                  subtitle: const Text('To your account email'),
                  value: _email,
                  onChanged: (v) => setState(() => _email = v),
                ),
                SwitchListTile(
                  title: const Text('In-app notifications'),
                  subtitle: const Text('Notification inbox'),
                  value: _inApp,
                  onChanged: (v) => setState(() => _inApp = v),
                ),
                const SizedBox(height: 20),
                Text('Activity',
                    style: theme.textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                SwitchListTile(
                  title: const Text('New followers'),
                  value: _newFollower,
                  onChanged: (v) => setState(() => _newFollower = v),
                ),
                SwitchListTile(
                  title: const Text('New messages'),
                  value: _newMessage,
                  onChanged: (v) => setState(() => _newMessage = v),
                ),
                SwitchListTile(
                  title: const Text('New comments on your posts'),
                  value: _newComment,
                  onChanged: (v) => setState(() => _newComment = v),
                ),
                SwitchListTile(
                  title: const Text('Job alerts'),
                  subtitle: const Text('New jobs matching your profile'),
                  value: _jobAlerts,
                  onChanged: (v) => setState(() => _jobAlerts = v),
                ),
                SwitchListTile(
                  title: const Text('News digest'),
                  subtitle: const Text('Daily or weekly summary'),
                  value: _newsDigest,
                  onChanged: (v) => setState(() => _newsDigest = v),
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