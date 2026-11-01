/// Map a job title to a Material icon by keyword. First hit wins.
///
/// Rules are ordered most-specific → most-generic. Do not reorder casually.
library;

import 'package:flutter/material.dart';

class _Rule {
  final List<String> keywords;
  final IconData icon;
  const _Rule(this.keywords, this.icon);
}

const List<_Rule> _rules = [
  // ── Transport ─────────────────────────────────────────────
  _Rule(['taxi', 'cab '], Icons.local_taxi),
  _Rule(['truck', 'lorry', 'camion'], Icons.local_shipping),
  _Rule(['bus driver', 'bus ', 'coach'], Icons.directions_bus),
  _Rule(['pilot', 'aviator', 'flight attendant'], Icons.flight),
  _Rule(['train driver', 'railway', 'railroad', 'locomotive', 'train'],
      Icons.train),
  _Rule(['metro', 'subway', 'underground', 'tram'], Icons.subway),
  _Rule(['sailor', 'captain', 'ship', 'boat', 'marine'], Icons.directions_boat),
  _Rule(['courier', 'delivery', 'postal', 'postman'], Icons.local_shipping),
  _Rule(['driver', 'chauffeur'], Icons.directions_car),

  // ── Medical ───────────────────────────────────────────────
  _Rule(['doctor', 'physician', 'surgeon', 'nurse', 'midwife', 'medical'],
      Icons.medical_services),
  _Rule(['dentist', 'dental'], Icons.medical_information),
  _Rule(['pharmacist', 'pharmacy'], Icons.local_pharmacy),
  _Rule(['veterinar'], Icons.pets),
  _Rule(['psycholog', 'therapist', 'counsel'], Icons.psychology),
  _Rule(['physiotherap', 'kinesi', 'kiné', 'kine'], Icons.accessibility_new),
  _Rule(['optician', 'optometrist'], Icons.visibility),

  // ── Education / research ─────────────────────────────────
  _Rule(['student', 'étudiant', 'etudiant', 'طالب', 'طالبة', 'تلميذ'],
      Icons.school_outlined),
  _Rule(['researcher', 'chercheur', 'scientist', 'scientifique'],
      Icons.science),
  _Rule(['teacher', 'professor', 'instructor', 'lecturer', 'tutor',
      'enseignant', 'professeur', 'أستاذ'],
      Icons.school),

  // ── Tech ──────────────────────────────────────────────────
  _Rule(['developer', 'programmer', 'software', 'coder', 'programmeur',
      'developpeur', 'développeur', 'frontend', 'front-end', 'backend',
      'back-end', 'fullstack', 'full-stack', 'devops', 'web dev', 'mobile dev',
      'app dev', 'مطور', 'مبرمج'],
      Icons.laptop),
  _Rule(['data scientist', 'data analyst', 'data engineer', 'analyst',
      'machine learning', 'ml engineer', 'بيانات'],
      Icons.analytics),
  _Rule(['qa ', 'quality assurance', 'tester', 'test engineer'],
      Icons.fact_check),
  _Rule(['security engineer', 'cybersecurity', 'cyber security'],
      Icons.security),
  _Rule(['network admin', 'sysadmin', 'system admin', 'devops engineer'],
      Icons.settings_ethernet),
  _Rule(['it support', 'helpdesk', 'help desk', 'tech support'], Icons.computer),

  // ── Engineering ───────────────────────────────────────────
  _Rule(['mechanical engineer', 'mechanical', 'mécanicien', 'mecanicien'],
      Icons.precision_manufacturing),
  _Rule(['electrical engineer', 'electrical engineering'],
      Icons.electrical_services),
  _Rule(['chemical engineer', 'chemistry', 'chimiste'], Icons.science),
  _Rule(['aerospace engineer', 'aerospace'], Icons.flight),
  _Rule(['civil engineer', 'civil'], Icons.engineering),
  _Rule(['engineer', 'ingénieur', 'ingenieur', 'مهندس'], Icons.engineering),
  _Rule(['software architect', 'system architect'], Icons.architecture),
  _Rule(['architect', 'architecte'], Icons.domain),

  // ── Design / creative ─────────────────────────────────────
  _Rule(['ux ', 'ui ', 'product designer', 'graphic designer', 'graphiste',
      'web designer', 'designer'],
      Icons.design_services),
  _Rule(['artist', 'artiste', 'illustrator', 'painter (art)', 'dessinateur'],
      Icons.brush),
  _Rule(['photographer', 'photographe', 'camera'], Icons.photo_camera),
  _Rule(['videographer', 'video editor', 'videographer'], Icons.videocam),
  _Rule(['musician', 'singer', 'composer', 'musicien', 'chanteur'],
      Icons.music_note),
  _Rule(['actor', 'actress', 'theater', 'acteur'], Icons.theater_comedy),
  _Rule(['writer', 'author', 'écrivain', 'ecrivain'], Icons.menu_book),
  _Rule(['journalist', 'reporter', 'editor', 'journaliste'],
      Icons.article),
  _Rule(['translator', 'traducteur', 'interpreter', 'interpret'], Icons.translate),

  // ── Business / office ────────────────────────────────────
  _Rule(['accountant', 'auditor', 'bookkeeper', 'comptable', 'محاسب'],
      Icons.calculate),
  _Rule(['lawyer', 'attorney', 'judge', 'legal', 'avocat', 'juge', 'محامي'],
      Icons.gavel),
  _Rule(['banker', 'bank ', 'finance', 'banquier'], Icons.account_balance),
  _Rule(['insurance', 'assurance'], Icons.verified_user),
  _Rule(['realtor', 'real estate', 'agent immobilier'], Icons.home_work),
  _Rule(['hr ', 'human resources', 'ressources humaines'], Icons.people),
  _Rule(['recruiter', 'recruteur'], Icons.person_search),
  _Rule(['marketing', 'growth', 'public relations', 'pr '],
      Icons.campaign),
  _Rule(['sales', 'salesperson', 'vendor', 'vendeur'], Icons.storefront),
  _Rule(['cashier', 'caissier'], Icons.point_of_sale),
  _Rule(['clerk', 'secretary', 'administrative', 'secrétaire', 'secretaire'],
      Icons.folder),
  _Rule(['receptionist', 'concierge', 'reception'], Icons.support_agent),
  _Rule(['manager', 'director', 'chief', 'head of', 'supervisor', 'lead'],
      Icons.business_center),
  _Rule(['ceo', 'cto', 'cfo', 'coo', 'founder', 'executive', 'pdg'],
      Icons.workspace_premium),

  // ── Trades ────────────────────────────────────────────────
  _Rule(['mechanic', 'auto mechanic', 'car mechanic'], Icons.car_repair),
  _Rule(['electrician', 'électricien', 'electricien'], Icons.electrical_services),
  _Rule(['plumber', 'plombier'], Icons.plumbing),
  _Rule(['carpenter', 'wood', 'joiner', 'menuisier'], Icons.carpenter),
  _Rule(['welder', 'welding', 'machinist', 'soudeur'], Icons.hardware),
  _Rule(['mason', 'bricklayer', 'maçon', 'macon'], Icons.construction),
  _Rule(['construction', 'builder', 'chantier'], Icons.construction),
  _Rule(['painter', 'decorator', 'peintre'], Icons.format_paint),
  _Rule(['technician', 'repair', 'technicien'], Icons.build),
  _Rule(['tailor', 'seamstress', 'garment', 'couturier'], Icons.checkroom),
  _Rule(['barber', 'hairdresser', 'beauty', 'coiffeur'], Icons.content_cut),

  // ── Food / hospitality ────────────────────────────────────
  _Rule(['chef', 'cook', 'baker', 'pastry', 'cuisinier', 'pâtissier'],
      Icons.restaurant),
  _Rule(['waiter', 'waitress', 'server', 'barista'], Icons.room_service),
  _Rule(['bartender', 'bar '], Icons.local_bar),
  _Rule(['hotel '], Icons.hotel),
  _Rule(['cleaner', 'janitor', 'housekeeper', 'agent d\'entretien'],
      Icons.cleaning_services),

  // ── Public service ───────────────────────────────────────
  _Rule(['police', 'officer', 'security guard', 'guard', 'gardien'],
      Icons.local_police),
  _Rule(['firefighter', 'pompier'], Icons.local_fire_department),
  _Rule(['soldier', 'army', 'military'], Icons.military_tech),
  _Rule(['government', 'gov ', 'fonctionnaire'], Icons.account_balance),

  // ── Agriculture / environment ────────────────────────────
  _Rule(['farmer', 'agricult', 'gardener', 'agriculteur', 'jardinier'],
      Icons.agriculture),
  _Rule(['fisher', 'fisherman', 'pêcheur', 'pecheur'], Icons.set_meal),
  _Rule(['forest', 'ranger', 'park'], Icons.park),

  // ── Other ─────────────────────────────────────────────────
  _Rule(['volunteer', 'bénévole', 'benevole'], Icons.volunteer_activism),
  _Rule(['intern', 'stagiaire'], Icons.school_outlined),
  _Rule(['porter', 'laborer', 'helper', 'worker'], Icons.engineering),
];

IconData iconForJobTitle(String? title) {
  if (title == null || title.trim().isEmpty) return Icons.badge_outlined;
  final t = ' ${title.toLowerCase()} ';
  for (final rule in _rules) {
    for (final kw in rule.keywords) {
      if (t.contains(kw)) return rule.icon;
    }
  }
  return Icons.badge_outlined;
}