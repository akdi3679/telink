import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';
import 'service_editor_page.dart';

class ServicesListPage extends ConsumerWidget {
  const ServicesListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<UserService>(
      title: 'Services',
      emptyText: 'No services yet.\nTap + to add what you offer.',
      provider: servicesProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => ServiceEditorPage(existing: item)),
        );
      },
      tileBuilder: (ctx, s) => ListTile(
        leading: Icon(_iconFor(s.serviceType)),
        title: Text(s.title),
        subtitle: Text(_subtitle(s)),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, s.title);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteService(s.id);
            ref.invalidate(servicesProvider);
            ref.invalidate(myProfileFullProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => ServiceEditorPage(existing: s)),
          );
          ref.invalidate(servicesProvider);
          ref.invalidate(myProfileFullProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }

  static IconData _iconFor(String type) {
    switch (type) {
      case 'volunteer': return Icons.volunteer_activism;
      case 'paid': return Icons.payments_outlined;
      default: return Icons.work_outline;
    }
  }

  static String _subtitle(UserService s) {
    final parts = <String>[s.priceLabel];
    if (s.timeFrom != null && s.timeTo != null) {
      parts.add('${s.timeFrom}–${s.timeTo}');
    } else if (s.timeFrom != null) {
      parts.add('From ${s.timeFrom}');
    }
    parts.add(s.serviceType);
    return parts.join(' · ');
  }
}