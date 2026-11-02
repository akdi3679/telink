import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/models/profile_lists.dart';
import '../../providers/profile_lists_providers.dart';
import '../../providers/profile_providers.dart';
import '_shared.dart';

class ExperienceListPage extends ConsumerWidget {
  const ExperienceListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityListPage<Experience>(
      title: 'Experience',
      emptyText: 'No experience entries yet.\nTap + to add one.',
      provider: experiencesProvider,
      onEdit: (ctx, r, item) async {
        await Navigator.of(ctx).push(
          MaterialPageRoute(builder: (_) => _ExperienceEditor(existing: item)),
        );
      },
      tileBuilder: (ctx, e) => ListTile(
        leading: const Icon(Icons.work_outline),
        title: Text(e.jobTitle),
        subtitle: Text(_subtitle(e)),
        trailing: IconButton(
          icon: const Icon(Icons.delete_outline),
          onPressed: () async {
            final ok = await confirmDelete(ctx, e.jobTitle);
            if (!ok) return;
            await ref
                .read(profileItemsRepositoryProvider)
                .deleteExperience(e.id);
            ref.invalidate(experiencesProvider);
            ref.invalidate(myCompletionProvider);
          },
        ),
        onTap: () async {
          await Navigator.of(ctx).push(
            MaterialPageRoute(builder: (_) => _ExperienceEditor(existing: e)),
          );
          ref.invalidate(experiencesProvider);
          ref.invalidate(myCompletionProvider);
        },
      ),
    );
  }

  String _subtitle(Experience e) {
    final parts = <String>[e.companyName];
    if (e.location != null && e.location!.isNotEmpty) parts.add(e.location!);
    final years = _years(e.startDate, e.endDate, e.currentlyWorking);
    if (years.isNotEmpty) parts.add(years);
    return parts.join(' · ');
  }

  String _years(DateTime? a, DateTime? b, bool current) {
    final s = a == null ? '' : a.year.toString();
    final e = current ? 'Present' : (b == null ? '' : b.year.toString());
    if (s.isEmpty && e.isEmpty) return '';
    if (s.isNotEmpty && e.isNotEmpty) return '$s–$e';
    if (s.isNotEmpty) return 'Since $s';
    return 'Until $e';
  }
}

class _ExperienceEditor extends ConsumerWidget {
  final Experience? existing;
  const _ExperienceEditor({this.existing});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return EntityFormPage(
      title: existing == null ? 'New experience' : 'Edit experience',
      fields: [
        FormFieldSpec(
          key: 'jobTitle',
          label: 'Job title',
          initialText: existing?.jobTitle,
          maxLength: 120,
        ),
        FormFieldSpec(
          key: 'companyName',
          label: 'Company',
          initialText: existing?.companyName,
          maxLength: 200,
        ),
        FormFieldSpec(
          key: 'location',
          label: 'Location',
          hint: 'City or region',
          initialText: existing?.location,
          maxLength: 200,
        ),
        FormFieldSpec(
          key: 'country',
          label: 'Country (ISO, e.g. TN)',
          initialText: existing?.country,
          maxLength: 80,
        ),
        FormFieldSpec(
          key: 'companyWebsite',
          label: 'Company website',
          hint: 'https://...',
          initialText: existing?.companyWebsite,
          maxLength: 500,
        ),
        FormFieldSpec(
          key: 'hoursPerWeek',
          label: 'Hours per week',
          hint: '0-168',
          type: FormFieldType.number,
          initialText: existing?.hoursPerWeek?.toString(),
        ),
        FormFieldSpec(
          key: 'hourlyRate',
          label: 'Hourly rate',
          hint: 'e.g. 25.00',
          type: FormFieldType.number,
          initialText: existing?.hourlyRate?.toString(),
        ),
        FormFieldSpec(
          key: 'currency',
          label: 'Currency',
          hint: 'TND / EUR / USD',
          initialText: existing?.currency,
          maxLength: 3,
        ),
        FormFieldSpec(
          key: 'role',
          label: 'Role',
          hint: 'employee / freelancer / entrepreneur / investor',
          type: FormFieldType.dropdown,
          initialText: existing?.role,
          options: const [
            'employee',
            'freelancer',
            'entrepreneur',
            'investor',
          ],
        ),
        FormFieldSpec(
          key: 'startDate',
          label: 'Start date',
          type: FormFieldType.date,
          initialText: _iso(existing?.startDate),
        ),
        FormFieldSpec(
          key: 'endDate',
          label: 'End date (leave blank if current)',
          type: FormFieldType.date,
          initialText: _iso(existing?.endDate),
        ),
        FormFieldSpec(
          key: 'currentlyWorking',
          label: 'I currently work here',
          type: FormFieldType.toggle,
          initialToggle: existing?.currentlyWorking ?? false,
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
          await repo.createExperience(values);
        } else {
          await repo.updateExperience(existing!.id, values);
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