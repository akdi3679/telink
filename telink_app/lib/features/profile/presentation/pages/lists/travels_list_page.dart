import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class TravelsListPage extends ConsumerWidget {
  const TravelsListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Travel>(
      title: 'Travels',
      emptyText: 'No travels yet.\nTap + to add a country you visited.',
      provider: travelsProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => _TravelEditor(existing: item)),
        );
      },
      tileBuilder: (ctx, t) => ListTile(
        leading: const Icon(Icons.flight_takeoff_outlined),
        title: Text(t.country),
        subtitle: Text(t.year.toString()),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, t.country);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteTravel(t.id);
            ref.invalidate(travelsProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _TravelEditor(existing: t)),
          );
          ref.invalidate(travelsProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }
}

class _TravelEditor extends ConsumerWidget {
  final Travel? existing;
  const _TravelEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New travel' : 'Edit travel',
      fields: [
        FormFieldSpec(
          key: 'country',
          label: 'Country (ISO 2-letter, e.g. TN, FR, DE)',
          initialText: existing?.country,
          maxLength: 2,
        ),
        FormFieldSpec(
          key: 'year',
          label: 'Year',
          type: FormFieldType.number,
          initialText: existing?.year.toString(),
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createTravel(values);
        } else {
          await repo.updateTravel(existing!.id, values);
        }
      },
    );
  }
}