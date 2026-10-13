import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class SkillsListPage extends ConsumerWidget {
  const SkillsListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Skill>(
      title: 'Skills',
      emptyText: 'No skills yet.\nTap + to add your first skill.',
      provider: skillsProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(
            builder: (_) => _SkillEditor(existing: item),
          ),
        );
      },
      tileBuilder: (ctx, s) => ListTile(
        leading: const Icon(Icons.bolt_outlined),
        title: Text(s.name),
        subtitle: s.level != null && s.level!.isNotEmpty
            ? Text(s.level!)
            : null,
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, s.name);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteSkill(s.id);
            ref.invalidate(skillsProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _SkillEditor(existing: s)),
          );
          ref.invalidate(skillsProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }
}

class _SkillEditor extends ConsumerWidget {
  final Skill? existing;
  const _SkillEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New skill' : 'Edit skill',
      fields: [
        FormFieldSpec(
          key: 'name',
          label: 'Skill',
          hint: 'e.g. Flutter, Plumbing, French',
          initialText: existing?.name,
          maxLength: 80,
        ),
        FormFieldSpec(
          key: 'level',
          label: 'Level',
          type: FormFieldType.dropdown,
          initialText: existing?.level,
          options: const ['beginner', 'intermediate', 'advanced', 'expert'],
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createSkill(values);
        } else {
          await repo.updateSkill(existing!.id, values);
        }
      },
    );
  }
}