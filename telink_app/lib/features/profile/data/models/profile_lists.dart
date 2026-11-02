/// List entities on the profile: skills, education, experience, hobbies,
/// interests, travels, formations, associated names.
///
/// One class per entity. Parsed from GET /profile/me or one of the
/// GET /profile/<entity> endpoints. All have an `id` and are owned by the
/// user, so the client only ever talks about them in the plural.
library;

class Skill {
  final String id;
  final String name;
  final String? level;
  final int endorsedCount;
  const Skill({
    required this.id,
    required this.name,
    this.level,
    this.endorsedCount = 0,
  });
  factory Skill.fromJson(Map<String, dynamic> j) => Skill(
        id: j['id'] as String,
        name: j['name'] as String,
        level: j['level'] as String?,
        endorsedCount: (j['endorsedCount'] as num?)?.toInt() ?? 0,
      );
}

class Education {
  final String id;
  final String school;
  final String? degree;
  final String? fieldOfStudy;
  final String? location;
  final String? country;
  final DateTime? startDate;
  final DateTime? endDate;
  final bool currentlyStudying;
  final String? description;
  final bool isPrimary;
  const Education({
    required this.id,
    required this.school,
    this.degree,
    this.fieldOfStudy,
    this.location,
    this.country,
    this.startDate,
    this.endDate,
    this.currentlyStudying = false,
    this.description,
    this.isPrimary = false,
  });
  factory Education.fromJson(Map<String, dynamic> j) => Education(
        id: j['id'] as String,
        school: j['school'] as String,
        degree: j['degree'] as String?,
        fieldOfStudy: j['fieldOfStudy'] as String?,
        location: j['location'] as String?,
        country: j['country'] as String?,
        startDate: _date(j['startDate']),
        endDate: _date(j['endDate']),
        currentlyStudying: (j['currentlyStudying'] as bool?) ?? false,
        description: j['description'] as String?,
        isPrimary: (j['isPrimary'] as bool?) ?? false,
      );
}

class Experience {
  final String id;
  final String jobTitle;
  final String companyName;
  final String? location;
  final String? country;
  final DateTime? startDate;
  final DateTime? endDate;
  final bool currentlyWorking;
  final int? hoursPerWeek;
  final String? companyWebsite;
  final String? description;
  final String? role;
  final double? hourlyRate;
  final String? currency;
  final bool isPrimary;
  const Experience({
    required this.id,
    required this.jobTitle,
    required this.companyName,
    this.location,
    this.country,
    this.startDate,
    this.endDate,
    this.currentlyWorking = false,
    this.hoursPerWeek,
    this.companyWebsite,
    this.description,
    this.role,
    this.hourlyRate,
    this.currency,
    this.isPrimary = false,
  });
  factory Experience.fromJson(Map<String, dynamic> j) => Experience(
        id: j['id'] as String,
        jobTitle: j['jobTitle'] as String,
        companyName: j['companyName'] as String,
        location: j['location'] as String?,
        country: j['country'] as String?,
        startDate: _date(j['startDate']),
        endDate: _date(j['endDate']),
        currentlyWorking: (j['currentlyWorking'] as bool?) ?? false,
        hoursPerWeek: (j['hoursPerWeek'] as num?)?.toInt(),
        companyWebsite: j['companyWebsite'] as String?,
        description: j['description'] as String?,
        role: j['role'] as String?,
        hourlyRate: (j['hourlyRate'] as num?)?.toDouble(),
        currency: j['currency'] as String?,
        isPrimary: (j['isPrimary'] as bool?) ?? false,
      );
}

class Hobby {
  final String id;
  final String name;
  const Hobby({required this.id, required this.name});
  factory Hobby.fromJson(Map<String, dynamic> j) =>
      Hobby(id: j['id'] as String, name: j['name'] as String);
}

class Interest {
  final String id;
  final String name;
  const Interest({required this.id, required this.name});
  factory Interest.fromJson(Map<String, dynamic> j) =>
      Interest(id: j['id'] as String, name: j['name'] as String);
}

class Travel {
  final String id;
  final String country;
  final int year;
  const Travel({required this.id, required this.country, required this.year});
  factory Travel.fromJson(Map<String, dynamic> j) => Travel(
        id: j['id'] as String,
        country: j['country'] as String,
        year: (j['year'] as num).toInt(),
      );
}

class Formation {
  final String id;
  final String name;
  final String? type;
  final int? year;
  final String? issuer;
  const Formation({
    required this.id,
    required this.name,
    this.type,
    this.year,
    this.issuer,
  });
  factory Formation.fromJson(Map<String, dynamic> j) => Formation(
        id: j['id'] as String,
        name: j['name'] as String,
        type: j['type'] as String?,
        year: (j['year'] as num?)?.toInt(),
        issuer: j['issuer'] as String?,
      );
}

class AssociatedName {
  final String id;
  final String label;
  final String value;
  const AssociatedName({
    required this.id,
    required this.label,
    required this.value,
  });
  factory AssociatedName.fromJson(Map<String, dynamic> j) => AssociatedName(
        id: j['id'] as String,
        label: j['label'] as String,
        value: j['value'] as String,
      );
}

DateTime? _date(Object? v) {
  if (v == null) return null;
  if (v is DateTime) return v;
  return DateTime.tryParse(v.toString());
}

class UserService {
  final String id;
  final String title;
  final String? description;
  final String? location;
  final String? timeFrom;
  final String? timeTo;
  final List<String> limitations;
  final bool isFree;
  final double? price;
  final String? currency;
  final String serviceType;
  final DateTime createdAt;
  final DateTime updatedAt;

  const UserService({
    required this.id,
    required this.title,
    this.description,
    this.location,
    this.timeFrom,
    this.timeTo,
    this.limitations = const [],
    this.isFree = false,
    this.price,
    this.currency,
    this.serviceType = 'other',
    required this.createdAt,
    required this.updatedAt,
  });

  factory UserService.fromJson(Map<String, dynamic> j) {
    double? p;
    final raw = j['price'];
    if (raw is num) {
      p = raw.toDouble();
    } else if (raw is String) {
      p = double.tryParse(raw);
    }
    return UserService(
      id: j['id'] as String,
      title: j['title'] as String,
      description: j['description'] as String?,
      location: j['location'] as String?,
      timeFrom: j['timeFrom'] as String?,
      timeTo: j['timeTo'] as String?,
      limitations: ((j['limitations'] as List?) ?? const [])
          .map((e) => e.toString())
          .toList(),
      isFree: (j['isFree'] as bool?) ?? false,
      price: p,
      currency: j['currency'] as String?,
      serviceType: (j['serviceType'] as String?) ?? 'other',
      createdAt: DateTime.parse(j['createdAt'] as String),
      updatedAt: DateTime.parse(j['updatedAt'] as String),
    );
  }

  String get priceLabel {
    if (isFree) return 'Free';
    if (price == null) return '—';
    return '${price!.toStringAsFixed(2)} ${currency ?? ''}'.trim();
  }
}