import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class EducationListPage extends ConsumerWidget {
  const EducationListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Education>(
      title: 'Education',
      emptyText: 'No education entries yet.\nTap + to add one.',
      provider: educationProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => _EducationEditor(existing: item)),
        );
      },
      tileBuilder: (ctx, e) => ListTile(
        leading: const Icon(Icons.school_outlined),
        title: Text(e.school),
        subtitle: _subtitle(e),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, e.school);
            if (!ok) return;
            await ref.read(profileItemsRepositoryProvider).deleteEducation(e.id);
            ref.invalidate(educationProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _EducationEditor(existing: e)),
          );
          ref.invalidate(educationProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }

  Widget? _subtitle(Education e) {
    final parts = <String>[];
    if (e.degree != null && e.degree!.isNotEmpty) parts.add(e.degree!);
    if (e.fieldOfStudy != null && e.fieldOfStudy!.isNotEmpty) {
      parts.add(e.fieldOfStudy!);
    }
    final years = _years(e.startDate, e.endDate);
    if (years.isNotEmpty) parts.add(years);
    if (parts.isEmpty) return null;
    return Text(parts.join(' · '));
  }

  String _years(DateTime? a, DateTime? b) {
    final s = a == null ? '' : a.year.toString();
    final e = b == null ? '' : b.year.toString();
    if (s.isEmpty && e.isEmpty) return '';
    if (s.isNotEmpty && e.isNotEmpty) return '$s–$e';
    if (s.isNotEmpty) return 'Since $s';
    return 'Until $e';
  }
}

class _EducationEditor extends ConsumerWidget {
  final Education? existing;
  const _EducationEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New education' : 'Edit education',
      fields: [
        FormFieldSpec(
          key: 'school',
          label: 'School',
          initialText: existing?.school,
          maxLength: 200,
        ),
        FormFieldSpec(
          key: 'degree',
          label: 'Degree',
          hint: 'e.g. Bachelor, Master',
          initialText: existing?.degree,
          maxLength: 200,
        ),
        FormFieldSpec(
          key: 'fieldOfStudy',
          label: 'Field of study',
          hint: 'e.g. Computer Science',
          initialText: existing?.fieldOfStudy,
          maxLength: 200,
        ),
        FormFieldSpec(
          key: 'startDate',
          label: 'Start date',
          type: FormFieldType.date,
          initialText: _iso(existing?.startDate),
        ),
        FormFieldSpec(
          key: 'endDate',
          label: 'End date',
          type: FormFieldType.date,
          initialText: _iso(existing?.endDate),
        ),
        FormFieldSpec(
          key: 'currentlyStudying',
          label: 'I currently study here',
          type: FormFieldType.toggle,
          initialToggle: existing?.currentlyStudying ?? false,
        ),
        FormFieldSpec(
          key: 'description',
          label: 'Description',
          type: FormFieldType.multiline,
          initialText: existing?.description,
          maxLength: 2000,
        ),
      ],
      onSave: (values) async {
        final repo = ref.read(profileItemsRepositoryProvider);
        if (existing == null) {
          await repo.createEducation(values);
        } else {
          await repo.updateEducation(existing!.id, values);
        }
      },
    );
  }

  static String? _iso(DateTime? d) {
    if (d == null) return null;
    return '${d.year.toString().padLeft(4, '0')}-'
        '${d.month.toString().padLeft(2, '0')}-'
        '${d.day.toString().padLeft(2, '0')}';
  }
}