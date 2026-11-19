class User {
  final String id;
  final String phone;
  final String email;
  final bool emailVerified;
  final bool phoneVerified;
  final bool profileCompleted;
  final String status;

  const User({
    required this.id,
    required this.phone,
    required this.email,
    required this.emailVerified,
    this.phoneVerified = false,
    this.profileCompleted = false,
    required this.status,
  });

  factory User.fromJson(Map<String, dynamic> j) => User(
        id: j['id'] as String,
        phone: j['phone'] as String,
        email: j['email'] as String? ?? '',
        emailVerified: j['emailVerified'] as bool? ?? false,
        phoneVerified: j['phoneVerified'] as bool? ?? false,
        profileCompleted: j['profileCompleted'] as bool? ?? false,
        status: j['status'] as String? ?? 'active',
      );
}

class Profile {
    final String firstName;
    final String lastName;
    final String role;
    final String jobTitle;
    final String? headline;
    final String? bio;
    final String? workTitle;
    final String? workCompany;
    final String? city;
    final String? country;
    final String? photoUrl;
    final String? bannerUrl;
    final String? username;
    final String? availabilityStatus;
    final List<String> supportNeeds;
    final List<String> supportOffers;
    final List<String> languages;
    final List<String> categories;

    // P3 additions
    final int? timeOfWeek;
    final DateTime? dateOfBirth;
    final String? address;
    final double? lat;
    final double? lng;
    final String? sexe; // male | female | other | prefer_not_to_say
    final String? photoPreset;
    final String? bannerPreset;
    final String? displayPhone;
    final String? displayEmail;

    const Profile({
      required this.firstName,
      required this.lastName,
      required this.role,
      required this.jobTitle,
      this.headline,
      this.bio,
      this.workTitle,
      this.workCompany,
      this.city,
      this.country,
      this.photoUrl,
      this.bannerUrl,
      this.username,
      this.availabilityStatus,
      this.supportNeeds = const [],
      this.supportOffers = const [],
      this.languages = const [],
      this.categories = const [],
      this.timeOfWeek,
      this.dateOfBirth,
      this.address,
      this.lat,
      this.lng,
      this.sexe,
      this.photoPreset,
      this.bannerPreset,
      this.displayPhone,
      this.displayEmail,
    });

    factory Profile.fromJson(Map<String, dynamic> j) => Profile(
          firstName: j['firstName'] as String? ?? '',
          lastName: j['lastName'] as String? ?? '',
          role: j['role'] as String? ?? '',
          jobTitle: j['jobTitle'] as String? ?? '',
          headline: j['headline'] as String?,
          bio: j['bio'] as String?,
          workTitle: j['workTitle'] as String?,
          workCompany: j['workCompany'] as String?,
          city: j['city'] as String?,
          country: j['country'] as String?,
          photoUrl: j['photoUrl'] as String?,
          bannerUrl: j['bannerUrl'] as String?,
          username: j['username'] as String?,
          availabilityStatus: j['availabilityStatus'] as String?,
          supportNeeds: ((j['supportNeeds'] as List?) ?? const []).cast<String>(),
          supportOffers: ((j['supportOffers'] as List?) ?? const []).cast<String>(),
          languages: (j['languages'] as List?)?.cast<String>() ?? const [],
          categories: (j['categories'] as List?)?.cast<String>() ?? const [],
          timeOfWeek: (j['timeOfWeek'] as num?)?.toInt(),
          dateOfBirth: j['dateOfBirth'] == null
              ? null
              : DateTime.tryParse(j['dateOfBirth'] as String),
          address: j['address'] as String?,
          lat: (j['lat'] as num?)?.toDouble(),
          lng: (j['lng'] as num?)?.toDouble(),
          sexe: j['sexe'] as String?,
          photoPreset: j['photoPreset'] as String?,
          bannerPreset: j['bannerPreset'] as String?,
          displayPhone: j['displayPhone'] as String?,
          displayEmail: j['displayEmail'] as String?,
        );

    Map<String, dynamic> toJson() => {
          'firstName': firstName,
          'lastName': lastName,
          'role': role,
          'jobTitle': jobTitle,
          'headline': headline,
          'bio': bio,
          'workTitle': workTitle,
          'workCompany': workCompany,
          'city': city,
          'country': country,
          'photoUrl': photoUrl,
          'bannerUrl': bannerUrl,
          'username': username,
          'availabilityStatus': availabilityStatus,
          'supportNeeds': supportNeeds,
          'supportOffers': supportOffers,
          'languages': languages,
          'categories': categories,
          'timeOfWeek': timeOfWeek,
          'dateOfBirth': dateOfBirth?.toIso8601String(),
          'address': address,
          'lat': lat,
          'lng': lng,
          'sexe': sexe,
          'photoPreset': photoPreset,
          'bannerPreset': bannerPreset,
          'displayPhone': displayPhone,
          'displayEmail': displayEmail,
        };
  }
class AuthResult {
  final User user;
  final Profile? profile;
  const AuthResult({required this.user, this.profile});
}
