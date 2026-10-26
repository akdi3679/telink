/// One-per-user entities on the profile: medical, earnings, and the three
/// preference groups.
///
/// Medical is encrypted at rest server-side. The DTO is plaintext; the server
/// decrypts before returning. This class never touches ciphertext.
library;

class Medical {
  final String? problem;
  final String? note;
  final String? allergies;
  final String? treatment;
  final String? blood;
  final String? weight;
  final String? height;
  final String? emergencyContactName;
  final String? emergencyContactPhone;
  final String? emergencyContactRelation;
  final bool organDonor;
  final Map<String, String> visibility;
  const Medical({
    this.problem,
    this.note,
    this.allergies,
    this.treatment,
    this.blood,
    this.weight,
    this.height,
    this.emergencyContactName,
    this.emergencyContactPhone,
    this.emergencyContactRelation,
    this.organDonor = false,
    this.visibility = const {},
  });
  factory Medical.fromJson(Map<String, dynamic> j) => Medical(
        problem: j['problem'] as String?,
        note: j['note'] as String?,
        allergies: j['allergies'] as String?,
        treatment: j['treatment'] as String?,
        blood: j['blood'] as String?,
        weight: j['weight'] as String?,
        height: j['height'] as String?,
        emergencyContactName: j['emergencyContactName'] as String?,
        emergencyContactPhone: j['emergencyContactPhone'] as String?,
        emergencyContactRelation: j['emergencyContactRelation'] as String?,
        organDonor: (j['organDonor'] as bool?) ?? false,
        visibility: (j['visibility'] as Map?)?.cast<String, String>() ?? const {},
      );
}

class Earnings {
  final double? hourlyRate;
  final String currency;
  const Earnings({this.hourlyRate, this.currency = 'TND'});
  factory Earnings.fromJson(Map<String, dynamic> j) {
    final raw = j['hourlyRate'];
    double? rate;
    if (raw is num) {
      rate = raw.toDouble();
    } else if (raw is String) {
      rate = double.tryParse(raw);
    }
    return Earnings(
      hourlyRate: rate,
      currency: (j['currency'] as String?) ?? 'TND',
    );
  }
}

class CallSmsPrefs {
  final String? callSound;
  final String? smsSound;
  final bool instantMessage;
  final String? customRingtone;
  final String? customSmsTone;
  const CallSmsPrefs({
    this.callSound,
    this.smsSound,
    this.instantMessage = true,
    this.customRingtone,
    this.customSmsTone,
  });
  factory CallSmsPrefs.fromJson(Map<String, dynamic> j) => CallSmsPrefs(
        callSound: j['callSound'] as String?,
        smsSound: j['smsSound'] as String?,
        instantMessage: (j['instantMessage'] as bool?) ?? true,
        customRingtone: j['customRingtone'] as String?,
        customSmsTone: j['customSmsTone'] as String?,
      );
}

class PrivacyPrefs {
  final bool showPhone;
  final bool showEmail;
  final bool showLocation;
  final bool showOnlineStatus;
  final bool showVisitorCount;
  final String allowMessagesFrom;
  final String allowFollowsFrom;
  const PrivacyPrefs({
    this.showPhone = true,
    this.showEmail = true,
    this.showLocation = true,
    this.showOnlineStatus = true,
    this.showVisitorCount = true,
    this.allowMessagesFrom = 'everyone',
    this.allowFollowsFrom = 'everyone',
  });
  factory PrivacyPrefs.fromJson(Map<String, dynamic> j) => PrivacyPrefs(
        showPhone: (j['showPhone'] as bool?) ?? true,
        showEmail: (j['showEmail'] as bool?) ?? true,
        showLocation: (j['showLocation'] as bool?) ?? true,
        showOnlineStatus: (j['showOnlineStatus'] as bool?) ?? true,
        showVisitorCount: (j['showVisitorCount'] as bool?) ?? true,
        allowMessagesFrom: (j['allowMessagesFrom'] as String?) ?? 'everyone',
        allowFollowsFrom: (j['allowFollowsFrom'] as String?) ?? 'everyone',
      );
}

class NotificationPrefs {
  final bool pushEnabled;
  final bool emailEnabled;
  final bool inAppEnabled;
  final bool newFollower;
  final bool newMessage;
  final bool newComment;
  final bool jobAlerts;
  final bool newsDigest;
  const NotificationPrefs({
    this.pushEnabled = true,
    this.emailEnabled = true,
    this.inAppEnabled = true,
    this.newFollower = true,
    this.newMessage = true,
    this.newComment = true,
    this.jobAlerts = true,
    this.newsDigest = true,
  });
  factory NotificationPrefs.fromJson(Map<String, dynamic> j) =>
      NotificationPrefs(
        pushEnabled: (j['pushEnabled'] as bool?) ?? true,
        emailEnabled: (j['emailEnabled'] as bool?) ?? true,
        inAppEnabled: (j['inAppEnabled'] as bool?) ?? true,
        newFollower: (j['newFollower'] as bool?) ?? true,
        newMessage: (j['newMessage'] as bool?) ?? true,
        newComment: (j['newComment'] as bool?) ?? true,
        jobAlerts: (j['jobAlerts'] as bool?) ?? true,
        newsDigest: (j['newsDigest'] as bool?) ?? true,
      );
}