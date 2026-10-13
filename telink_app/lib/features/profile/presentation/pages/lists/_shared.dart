/// Shared building blocks for the 8 list-entity editors.
///
/// `EntityListPage<T>` renders the standard list UI (scaffold, add FAB, empty
/// state, error state). `EntityFormPage` renders a field-driven form for both
/// create and edit. Together they reduce each entity page to ~40 lines.
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers/profile_providers.dart';

// -----------------------------------------------------------------------------
// List
// -----------------------------------------------------------------------------

class EntityListPage<T> extends ConsumerWidget {
  final String title;
  final String emptyText;
  final FutureProvider<List<T>> provider;
  final Widget Function(BuildContext context, T item) tileBuilder;
  final Future<void> Function(BuildContext context, WidgetRef ref, T? item)
      onEdit;

  const EntityListPage({
    super.key,
    required this.title,
    required this.emptyText,
    required this.provider,
    required this.tileBuilder,
    required this.onEdit,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(provider);
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      floatingActionButton: FloatingActionButton(
        onPressed: () async {
          await onEdit(context, ref, null);
          if (context.mounted) {
            ref.invalidate(provider);
            ref.invalidate(myCompletionProvider);
          }
        },
        child: const Icon(Icons.add),
      ),
      body: async.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Text('Error: $e', textAlign: TextAlign.center),
          ),
        ),
        data: (items) {
          if (items.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Text(
                  emptyText,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.grey.shade600),
                ),
              ),
            );
          }
          return ListView.separated(
            itemCount: items.length,
            separatorBuilder: (_, __) => const Divider(height: 1),
            itemBuilder: (_, i) => tileBuilder(context, items[i]),
          );
        },
      ),
    );
  }
}

Future<void> refreshAfterEdit(
  BuildContext context,
  WidgetRef ref,
  FutureProvider provider,
) async {
  if (context.mounted) {
    ref.invalidate(provider);
    ref.invalidate(myCompletionProvider);
  }
}

Future<bool> confirmDelete(BuildContext context, String label) async {
  return await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: Text('Delete $label?'),
          content: const Text('This cannot be undone.'),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(c, false),
                child: const Text('Cancel')),
            TextButton(
                onPressed: () => Navigator.pop(c, true),
                child: const Text('Delete')),
          ],
        ),
      ) ??
      false;
}

// -----------------------------------------------------------------------------
// Form
// -----------------------------------------------------------------------------

enum FormFieldType { text, multiline, number, date, dropdown, toggle }

class FormFieldSpec {
  final String key;
  final String label;
  final String? hint;
  final FormFieldType type;
  final String? initialText;
  final bool? initialToggle;
  final int? maxLength;
  final List<String>? options;

  const FormFieldSpec({
    required this.key,
    required this.label,
    this.hint,
    this.type = FormFieldType.text,
    this.initialText,
    this.initialToggle,
    this.maxLength,
    this.options,
  });
}

class EntityFormPage extends ConsumerStatefulWidget {
  final String title;
  final List<FormFieldSpec> fields;
  final Future<void> Function(Map<String, dynamic> values) onSave;

  const EntityFormPage({
    super.key,
    required this.title,
    required this.fields,
    required this.onSave,
  });

  @override
  ConsumerState<EntityFormPage> createState() => _EntityFormPageState();
}

class _EntityFormPageState extends ConsumerState<EntityFormPage> {
  late final Map<String, TextEditingController> _texts;
  late final Map<String, bool> _toggles;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _texts = {};
    _toggles = {};
    for (final f in widget.fields) {
      if (f.type == FormFieldType.toggle) {
        _toggles[f.key] = f.initialToggle ?? false;
      } else {
        _texts[f.key] = TextEditingController(text: f.initialText ?? '');
      }
    }
  }

  @override
  void dispose() {
    for (final c in _texts.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final values = <String, dynamic>{};
      for (final f in widget.fields) {
        if (f.type == FormFieldType.toggle) {
          values[f.key] = _toggles[f.key] ?? false;
        } else {
          final v = _texts[f.key]?.text.trim() ?? '';
          if (v.isEmpty) continue;
          if (f.type == FormFieldType.number) {
            final n = int.tryParse(v);
            if (n == null) throw 'Not a valid number for ${f.label}';
            values[f.key] = n;
          } else {
            values[f.key] = v;
          }
        }
      }
      await widget.onSave(values);
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      setState(() => _error = 'Save failed: $e');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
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
          for (final f in widget.fields) ...[
            _buildField(context, f),
            const SizedBox(height: 14),
          ],
          if (_error != null) ...[
            Text(_error!,
                style:
                    TextStyle(color: Theme.of(context).colorScheme.error)),
            const SizedBox(height: 12),
          ],
        ],
      ),
    );
  }

  Widget _buildField(BuildContext context, FormFieldSpec f) {
    switch (f.type) {
      case FormFieldType.toggle:
        return SwitchListTile(
          title: Text(f.label),
          value: _toggles[f.key] ?? false,
          onChanged: (v) => setState(() => _toggles[f.key] = v),
        );

      case FormFieldType.dropdown:
        return DropdownButtonFormField<String>(
          initialValue: (_texts[f.key]?.text.isEmpty ?? true)
              ? null
              : _texts[f.key]!.text,
          decoration: InputDecoration(
            labelText: f.label,
            border: const OutlineInputBorder(),
          ),
          items: [
            const DropdownMenuItem<String>(
                value: null, child: Text('Not set')),
            ...(f.options ?? const []).map(
              (o) => DropdownMenuItem<String>(value: o, child: Text(o)),
            ),
          ],
          onChanged: (v) =>
              setState(() => _texts[f.key]!.text = v ?? ''),
        );

      case FormFieldType.date:
        return InkWell(
          onTap: () async {
            final now = DateTime.now();
            final initial = DateTime.tryParse(_texts[f.key]!.text) ?? now;
            final picked = await showDatePicker(
              context: context,
              initialDate: initial,
              firstDate: DateTime(1900),
              lastDate: DateTime(now.year + 10),
            );
            if (picked != null) {
              setState(() {
                _texts[f.key]!.text =
                    '${picked.year.toString().padLeft(4, '0')}-'
                    '${picked.month.toString().padLeft(2, '0')}-'
                    '${picked.day.toString().padLeft(2, '0')}';
              });
            }
          },
          child: InputDecorator(
            decoration: InputDecoration(
              labelText: f.label,
              hintText: f.hint,
              border: const OutlineInputBorder(),
              suffixIcon: const Icon(Icons.calendar_today, size: 18),
            ),
            child: Text(
              _texts[f.key]!.text.isEmpty
                  ? (f.hint ?? 'Tap to pick a date')
                  : _texts[f.key]!.text,
              style: TextStyle(
                color: _texts[f.key]!.text.isEmpty
                    ? Theme.of(context).hintColor
                    : null,
              ),
            ),
          ),
        );

      case FormFieldType.multiline:
      case FormFieldType.number:
      case FormFieldType.text:
        return TextField(
          controller: _texts[f.key],
          maxLines: f.type == FormFieldType.multiline ? 4 : 1,
          maxLength: f.maxLength,
          keyboardType: f.type == FormFieldType.number
              ? TextInputType.number
              : TextInputType.text,
          decoration: InputDecoration(
            labelText: f.label,
            hintText: f.hint,
            border: const OutlineInputBorder(),
          ),
        );
    }
  }
}