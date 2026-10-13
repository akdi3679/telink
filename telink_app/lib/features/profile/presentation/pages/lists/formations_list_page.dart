import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class FormationsListPage extends ConsumerWidget {
  const FormationsListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Formation>(
      title: 'Formations',
      emptyText:
          'No formations yet.\nTap + to add a certification, course, or training.',
      provider: formationsProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => _FormationEditor(existing: item)),
        );
      },
      tileBuilder: (ctx, f) => ListTile(
        leading: const Icon(Icons.workspace_premium_outlined),
        title: Text(f.name),
        subtitle: Text(_subtitle(f)),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, f.name);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteFormation(f.id);
            ref.invalidate(formationsProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _FormationEditor(existing: f)),
          );
          ref.invalidate(formationsProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }

  String _subtitle(Formation f) {
    final parts = <String>[];
    if (f.issuer != null && f.issuer!.isNotEmpty) parts.add(f.issuer!);
    if (f.type != null && f.type!.isNotEmpty) parts.add(f.type!);
    if (f.year != null) parts.add(f.year!.toString());
    return parts.join(' · ');
  }
}

class _FormationEditor extends ConsumerWidget {
  final Formation? existing;
  const _FormationEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New formation' : 'Edit formation',
      fields: [
        FormFieldSpec(
          key: 'name',
          label: 'Name',
          hint: 'e.g. AWS Solutions Architect',
          initialText: existing?.name,
          maxLength: 200,
        ),
        FormFieldSpec(
          key: 'type',
          label: 'Type',
          type: FormFieldType.dropdown,
          initialText: existing?.type,
          options: const ['certification', 'course', 'training', 'bootcamp'],
        ),
        FormFieldSpec(
          key: 'year',
          label: 'Year',
          type: FormFieldType.number,
          initialText: existing?.year?.toString(),
        ),
        FormFieldSpec(
          key: 'issuer',
          label: 'Issuer',
          hint: 'e.g. Amazon, Coursera',
          initialText: existing?.issuer,
          maxLength: 200,
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createFormation(values);
        } else {
          await repo.updateFormation(existing!.id, values);
        }
      },
    );
  }
}