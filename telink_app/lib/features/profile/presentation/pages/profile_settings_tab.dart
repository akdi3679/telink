/// Settings tab — houses the security cards that used to live on the flat
/// profile page. Every route here is unchanged; only the container moved.
library;

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routing/routes.dart';

class ProfileSettingsTab extends StatelessWidget {
  const ProfileSettingsTab({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    Widget card({
      required IconData icon,
      required String title,
      required String subtitle,
      required VoidCallback onTap,
      Color? iconColor,
      Color? textColor,
    }) {
      return Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Card(
          child: ListTile(
            leading: Icon(icon, color: iconColor),
            title: Text(title, style: TextStyle(color: textColor)),
            subtitle: Text(subtitle),
            trailing: const Icon(Icons.chevron_right),
            onTap: onTap,
          ),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Account', style: theme.textTheme.titleMedium),
        const SizedBox(height: 8),
        card(
          icon: Icons.edit_outlined,
          title: 'Edit profile',
          subtitle: 'Name, headline, work, city, photo',
          onTap: () => context.push(Routes.profileEdit),
        ),
        card(
          icon: Icons.lock_outline,
          title: 'Change password',
          subtitle: 'Update your account password',
          onTap: () => context.push(Routes.profileChangePassword),
        ),
        card(
          icon: Icons.security,
          title: 'Two-factor authentication',
          subtitle: 'Passkeys, security questions, TOTP',
          onTap: () => context.push(Routes.profileTwoFactor),
        ),
        const SizedBox(height: 16),
        Text('Security', style: theme.textTheme.titleMedium),
        const SizedBox(height: 8),
        card(
          icon: Icons.verified_user_outlined,
          title: 'Bio Verification',
          subtitle: 'Face, hand, biometrics, security questions',
          onTap: () => context.push(Routes.profileBioVerification),
        ),
        card(
          icon: Icons.help_outline,
          title: 'Security questions',
          subtitle: 'Used to confirm high-risk actions',
          onTap: () => context.push(Routes.profileSecurityQuestions),
        ),
        card(
          icon: Icons.vpn_key_outlined,
          title: 'Passkeys',
          subtitle: 'Sign in without a password',
          onTap: () => context.push(Routes.profilePasskeys),
        ),
        card(
          icon: Icons.shield_outlined,
          title: 'Recovery codes',
          subtitle: 'Backup access if you lose your password and passkey',
          onTap: () => context.push(Routes.profileRecovery),
        ),
        card(
          icon: Icons.devices_outlined,
          title: 'Active sessions',
          subtitle: 'Devices currently signed in',
          onTap: () => context.push(Routes.profileActiveSessions),
        ),
        card(
          icon: Icons.history_outlined,
          title: 'Login activity',
          subtitle: 'Recent sign-ins and attempts',
          onTap: () => context.push(Routes.profileLoginHistory),
        ),
        card(
          icon: Icons.checklist_outlined,
          title: 'Security overview',
          subtitle: 'See everything protecting your account',
          onTap: () => context.push(Routes.profileSecurityOverview),
        ),
        const SizedBox(height: 16),
        Text('Danger zone', style: theme.textTheme.titleMedium),
        const SizedBox(height: 8),
        card(
          icon: Icons.delete_forever,
          title: 'Delete account',
          subtitle: 'Permanently remove your account and data',
          iconColor: theme.colorScheme.error,
          textColor: theme.colorScheme.error,
          onTap: () => context.push(Routes.profileDeleteAccount),
        ),
      ],
    );
  }
}