import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class AssociatedNamesListPage extends ConsumerWidget {
  const AssociatedNamesListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<AssociatedName>(
      title: 'Also known as',
      emptyText:
          'No other names yet.\nTap + to add a nickname, maiden name, or transliteration.',
      provider: associatedNamesProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(
            builder: (_) => _AssociatedNameEditor(existing: item),
          ),
        );
      },
      tileBuilder: (ctx, a) => ListTile(
        leading: const Icon(Icons.badge_outlined),
        title: Text(a.value),
        subtitle: Text(a.label),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, a.value);
            if (!ok) return;
            await ref
                .read(profileItemsRepositoryProvider)
                .deleteAssociatedName(a.id);
            ref.invalidate(associatedNamesProvider);
            ref.invalidate(myProfileFullProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(
              builder: (_) => _AssociatedNameEditor(existing: a),
            ),
          );
          ref.invalidate(associatedNamesProvider);
          ref.invalidate(myProfileFullProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }
}

class _AssociatedNameEditor extends ConsumerWidget {
  final AssociatedName? existing;
  const _AssociatedNameEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New name' : 'Edit name',
      fields: [
        FormFieldSpec(
          key: 'label',
          label: 'Label',
          hint: 'e.g. Nickname, Maiden name, Transliteration',
          initialText: existing?.label,
          maxLength: 60,
        ),
        FormFieldSpec(
          key: 'value',
          label: 'Name',
          hint: 'The name itself',
          initialText: existing?.value,
          maxLength: 200,
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createAssociatedName(values);
        } else {
          await repo.updateAssociatedName(existing!.id, values);
        }
      },
    );
  }
}