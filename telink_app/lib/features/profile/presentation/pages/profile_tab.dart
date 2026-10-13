/// Profile tab — 5-tab shell wrapping the fiche.
///
/// Tabs:
///   General     — seal header, bio, work, completion widget
///   Contact     — email, phone, city, country
///   Medical     — locked behind step-up (editor in S5)
///   Call & SMS  — preferences (editor in S4)
///   Settings    — security cards, delete account
library;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/profile_providers.dart';
import 'profile_call_sms_tab.dart';
import 'profile_contact_tab.dart';
import 'profile_general_tab.dart';
import 'profile_medical_tab.dart';
import 'profile_settings_tab.dart';

class ProfileTab extends ConsumerWidget {
  const ProfileTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Profile'),
          actions: [
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'Refresh',
              onPressed: () {
                ref.invalidate(myProfileFullProvider);
                ref.invalidate(myCompletionProvider);
              },
            ),
          ],
          bottom: const TabBar(
            isScrollable: true,
            tabAlignment: TabAlignment.start,
            tabs: [
              Tab(text: 'General'),
              Tab(text: 'Contact'),
              Tab(text: 'Medical'),
              Tab(text: 'Call & SMS'),
              Tab(text: 'Settings'),
            ],
          ),
        ),
        body: const TabBarView(
          children: [
            ProfileGeneralTab(),
            ProfileContactTab(),
            ProfileMedicalTab(),
            ProfileCallSmsTab(),
            ProfileSettingsTab(),
          ],
        ),
      ),
    );
  }
}