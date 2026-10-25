import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';

class ServiceEditorPage extends ConsumerStatefulWidget {
  final UserService? existing;
  const ServiceEditorPage({this.existing, super.key});

  @override
  ConsumerState<ServiceEditorPage> createState() => _ServiceEditorPageState();
}

class _ServiceEditorPageState extends ConsumerState<ServiceEditorPage> {
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _location = TextEditingController();
  final _timeFrom = TextEditingController();
  final _timeTo = TextEditingController();
  final _price = TextEditingController();
  final _currency = TextEditingController(text: 'TND');
  final _limitationCtrl = TextEditingController();

  final List<String> _limitations = [];
  String _serviceType = 'other';
  bool _isFree = false;

  bool _saving = false;
  bool _seeded = false;
  String? _error;

  static const _serviceTypes = ['volunteer', 'paid', 'other'];
  static const _currencies = ['TND', 'EUR', 'USD', 'GBP', 'MAD', 'DZD'];

  @override
  void initState() {
    super.initState();
    _seed();
  }

  @override
  void dispose() {
    for (final c in [
      _title, _description, _location, _timeFrom, _timeTo,
      _price, _currency, _limitationCtrl,
    ]) { c.dispose(); }
    super.dispose();
  }

  void _seed() {
    if (_seeded) return;
    final s = widget.existing;
    if (s == null) { _seeded = true; return; }
    _title.text = s.title;
    _description.text = s.description ?? '';
    _location.text = s.location ?? '';
    _timeFrom.text = s.timeFrom ?? '';
    _timeTo.text = s.timeTo ?? '';
    _price.text = s.price?.toString() ?? '';
    _currency.text = s.currency ?? 'TND';
    _limitations.addAll(s.limitations);
    _serviceType = _serviceTypes.contains(s.serviceType) ? s.serviceType : 'other';
    _isFree = s.isFree;
    _seeded = true;
  }

  void _addLimitation() {
    final t = _limitationCtrl.text.trim();
    if (t.isEmpty) return;
    setState(() {
      _limitations.add(t);
      _limitationCtrl.clear();
    });
  }

  Future<void> _save() async {
    if (_title.text.trim().isEmpty) {
      setState(() => _error = 'Title is required');
      return;
    }
    setState(() { _saving = true; _error = null; });
    try {
      final data = <String, dynamic>{
        'title': _title.text.trim(),
        'serviceType': _serviceType,
        if (_description.text.trim().isNotEmpty)
          'description': _description.text.trim(),
        if (_location.text.trim().isNotEmpty)
          'location': _location.text.trim(),
        if (_timeFrom.text.trim().isNotEmpty)
          'timeFrom': _timeFrom.text.trim(),
        if (_timeTo.text.trim().isNotEmpty)
          'timeTo': _timeTo.text.trim(),
        'limitations': _limitations,
        'isFree': _isFree,
        if (!_isFree && _price.text.trim().isNotEmpty)
          'price': double.tryParse(_price.text.trim()),
        if (!_isFree && _price.text.trim().isNotEmpty)
          'currency': _currency.text.trim().toUpperCase(),
      };

      final repo = ref.read(profileItemsRepositoryProvider);
      if (widget.existing == null) {
        await repo.createService(data);
      } else {
        await repo.updateService(widget.existing!.id, data);
      }
      ref.invalidate(servicesProvider);
      ref.invalidate(myProfileFullProvider);
      ref.invalidate(myCompletionProvider);
      if (!mounted) return;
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
        title: Text(widget.existing == null ? 'New service' : 'Edit service'),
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
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _label(theme, 'What you offer'),
          TextField(
            controller: _title,
            maxLength: 120,
            decoration: const InputDecoration(
              labelText: 'Title *',
              hintText: 'e.g. Plumbing repair, Guitar lessons',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _description,
            maxLines: 3,
            maxLength: 1000,
            decoration: const InputDecoration(
              labelText: 'Description',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _serviceType,
            decoration: const InputDecoration(
              labelText: 'Type *',
              border: OutlineInputBorder(),
            ),
            items: _serviceTypes
                .map((t) => DropdownMenuItem(
                      value: t,
                      child: Text(t[0].toUpperCase() + t.substring(1)),
                    ))
                .toList(),
            onChanged: (v) { if (v != null) setState(() => _serviceType = v); },
          ),
          const SizedBox(height: 20),
          _label(theme, 'When and where'),
          TextField(
            controller: _location,
            decoration: const InputDecoration(
              labelText: 'Location (optional)',
              hintText: 'Tunis, Remote, etc.',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _timeFrom,
                  decoration: const InputDecoration(
                    labelText: 'From (optional)',
                    hintText: '09:00 or Mon',
                    border: OutlineInputBorder(),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: _timeTo,
                  decoration: const InputDecoration(
                    labelText: 'To (optional)',
                    hintText: '17:00 or Fri',
                    border: OutlineInputBorder(),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          _label(theme, 'Price'),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('This service is free'),
            value: _isFree,
            onChanged: (v) => setState(() => _isFree = v),
          ),
          if (!_isFree)
            Row(
              children: [
                Expanded(
                  flex: 3,
                  child: TextField(
                    controller: _price,
                    keyboardType:
                        const TextInputType.numberWithOptions(decimal: true),
                    inputFormatters: [
                      FilteringTextInputFormatter.allow(RegExp(r'^\d*\.?\d{0,2}')),
                    ],
                    decoration: const InputDecoration(
                      labelText: 'Price per hour',
                      border: OutlineInputBorder(),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 2,
                  child: DropdownButtonFormField<String>(
                    initialValue: _currencies.contains(_currency.text)
                        ? _currency.text
                        : 'TND',
                    decoration: const InputDecoration(
                      labelText: 'Currency',
                      border: OutlineInputBorder(),
                    ),
                    items: _currencies
                        .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                        .toList(),
                    onChanged: (v) { if (v != null) setState(() => _currency.text = v); },
                  ),
                ),
              ],
            ),
          const SizedBox(height: 20),
          _label(theme, 'What is NOT included'),
          if (_limitations.isNotEmpty)
            ..._limitations.asMap().entries.map(
                  (e) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                    leading: const Icon(Icons.remove_circle_outline, size: 18),
                    title: Text(e.value),
                    trailing: IconButton(
                      icon: const Icon(Icons.close, size: 18),
                      onPressed: () => setState(() => _limitations.removeAt(e.key)),
                    ),
                  ),
                ),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _limitationCtrl,
                  decoration: const InputDecoration(
                    hintText: 'e.g. No materials included',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  onSubmitted: (_) => _addLimitation(),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.add),
                onPressed: _addLimitation,
                tooltip: 'Add limitation',
              ),
            ],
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

  Widget _label(ThemeData theme, String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(text,
          style: theme.textTheme.titleMedium
              ?.copyWith(fontWeight: FontWeight.w700)),
    );
  }
}