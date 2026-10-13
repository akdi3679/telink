import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class HobbiesListPage extends ConsumerWidget {
  const HobbiesListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Hobby>(
      title: 'Hobbies',
      emptyText: 'No hobbies yet.\nTap + to add one.',
      provider: hobbiesProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => _HobbyEditor(existing: item)),
        );
      },
      tileBuilder: (ctx, h) => ListTile(
        leading: const Icon(Icons.sports_esports_outlined),
        title: Text(h.name),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, h.name);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteHobby(h.id);
            ref.invalidate(hobbiesProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _HobbyEditor(existing: h)),
          );
          ref.invalidate(hobbiesProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }
}

class _HobbyEditor extends ConsumerWidget {
  final Hobby? existing;
  const _HobbyEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New hobby' : 'Edit hobby',
      fields: [
        FormFieldSpec(
          key: 'name',
          label: 'Hobby',
          hint: 'e.g. Chess, Photography, Hiking',
          initialText: existing?.name,
          maxLength: 60,
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createHobby(values);
        } else {
          await repo.updateHobby(existing!.id, values);
        }
      },
    );
  }
}