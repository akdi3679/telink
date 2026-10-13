import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class InterestsListPage extends ConsumerWidget {
  const InterestsListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Interest>(
      title: 'Interests',
      emptyText: 'No interests yet.\nTap + to add one.',
      provider: interestsProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => _InterestEditor(existing: item)),
        );
      },
      tileBuilder: (ctx, i) => ListTile(
        leading: const Icon(Icons.star_outline),
        title: Text(i.name),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, i.name);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteInterest(i.id);
            ref.invalidate(interestsProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _InterestEditor(existing: i)),
          );
          ref.invalidate(interestsProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }
}

class _InterestEditor extends ConsumerWidget {
  final Interest? existing;
  const _InterestEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New interest' : 'Edit interest',
      fields: [
        FormFieldSpec(
          key: 'name',
          label: 'Interest',
          hint: 'e.g. Machine learning, Local history',
          initialText: existing?.name,
          maxLength: 60,
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createInterest(values);
        } else {
          await repo.updateInterest(existing!.id, values);
        }
      },
    );
  }
}