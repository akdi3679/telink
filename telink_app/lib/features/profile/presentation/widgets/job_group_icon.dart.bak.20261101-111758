/// Map a job title to a Material icon by keyword. First hit wins.
library;

import 'package:flutter/material.dart';

class _Rule {
  final List<String> keywords;
  final IconData icon;
  const _Rule(this.keywords, this.icon);
}

const List<_Rule> _rules = [
  _Rule(['taxi', 'cab ', 'chauffeur', 'driver', 'truck', 'bus ', 'pilot'],
      Icons.directions_car),
  _Rule(['train', 'metro', 'rail', 'ship', 'captain', 'sailor'],
      Icons.directions_boat),
  _Rule(['courier', 'delivery', 'postal'], Icons.local_shipping),
  _Rule(['doctor', 'physician', 'surgeon', 'nurse', 'midwife', 'medical'],
      Icons.medical_services),
  _Rule(['dentist', 'dental'], Icons.medical_information),
  _Rule(['pharmacist', 'pharmacy'], Icons.local_pharmacy),
  _Rule(['veterinar'], Icons.pets),
  _Rule(['psycholog', 'therapist', 'counsel'], Icons.psychology),
  _Rule(['teacher', 'professor', 'instructor', 'lecturer', 'tutor'],
      Icons.school),
  _Rule(['developer', 'programmer', 'software', 'coder', 'programmeur',
       'developpeur', 'développeur', 'frontend', 'backend', 'fullstack',
       'full-stack', 'devops', 'web dev', 'mobile dev', 'app dev',
       'مطور', 'مبرمج'],
      Icons.laptop),
  _Rule(['engineer', 'ingénieur', 'ingenieur', 'architect', 'architecte',
       'مهندس'],
      Icons.engineering),
  _Rule(['data scientist', 'data analyst', 'analyst'], Icons.analytics),
  _Rule(['designer', 'ux ', 'ui ', 'graphic'], Icons.palette),
  _Rule(['technician', 'mechanic', 'electrician', 'repair'], Icons.build),
  _Rule(['it support', 'helpdesk'], Icons.computer),
  _Rule(['plumber', 'pipe'], Icons.plumbing),
  _Rule(['carpenter', 'wood', 'joiner'], Icons.carpenter),
  _Rule(['electrician', 'electrical'], Icons.electrical_services),
  _Rule(['welder', 'welding', 'machinist'], Icons.hardware),
  _Rule(['mason', 'bricklayer', 'construction', 'builder'], Icons.construction),
  _Rule(['painter', 'decorator'], Icons.format_paint),
  _Rule(['tailor', 'seamstress', 'garment'], Icons.checkroom),
  _Rule(['chef', 'cook', 'baker', 'pastry'], Icons.restaurant),
  _Rule(['waiter', 'waitress', 'server', 'barista'], Icons.room_service),
  _Rule(['bartender', 'bar '], Icons.local_bar),
  _Rule(['hotel', 'concierge', 'reception'], Icons.hotel),
  _Rule(['sales', 'salesperson', 'shop', 'store', 'cashier', 'vendor'],
      Icons.storefront),
  _Rule(['clerk', 'secretary', 'assistant', 'administrative'], Icons.folder),
  _Rule(['accountant', 'auditor', 'bookkeeper'], Icons.calculate),
  _Rule(['lawyer', 'attorney', 'judge', 'legal'], Icons.gavel),
  _Rule(['manager', 'director', 'chief', 'head of', 'supervisor', 'lead'],
      Icons.business_center),
  _Rule(['ceo', 'cto', 'cfo', 'founder', 'executive'], Icons.workspace_premium),
  _Rule(['police', 'officer', 'security', 'guard'], Icons.local_police),
  _Rule(['firefighter'], Icons.local_fire_department),
  _Rule(['soldier', 'army', 'military'], Icons.military_tech),
  _Rule(['farmer', 'agricult', 'gardener'], Icons.agriculture),
  _Rule(['fisher'], Icons.set_meal),
  _Rule(['forest', 'ranger', 'park'], Icons.park),
  _Rule(['journalist', 'reporter', 'editor'], Icons.edit_note),
  _Rule(['photographer', 'camera'], Icons.photo_camera),
  _Rule(['musician', 'singer', 'composer'], Icons.music_note),
  _Rule(['actor', 'actress', 'theater'], Icons.theater_comedy),
  _Rule(['writer', 'author'], Icons.menu_book),
  _Rule(['cleaner', 'janitor', 'housekeeper'], Icons.cleaning_services),
  _Rule(['porter', 'laborer', 'helper', 'worker'], Icons.engineering),
  _Rule(['barber', 'hairdresser', 'beauty'], Icons.content_cut),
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