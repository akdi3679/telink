/// Map a job title (free text from ESCO or user) to a Material icon.
///
/// Case-insensitive keyword match. First hit wins. Order matters: more
/// specific keywords before generic ones.
///
/// If nothing matches, returns Icons.work_outline.
library;

import 'package:flutter/material.dart';

class _Rule {
  final List<String> keywords;
  final IconData icon;
  const _Rule(this.keywords, this.icon);
}

const List<_Rule> _rules = [
  // Vehicles / transport
  _Rule(['taxi', 'cab ', 'chauffeur', 'driver', 'truck', 'bus ', 'pilot'],
      Icons.directions_car),
  _Rule(['train', 'metro', 'rail', 'ship', 'captain', 'sailor'],
      Icons.directions_boat),
  _Rule(['courier', 'delivery', 'postal', 'postman'], Icons.local_shipping),

  // Healthcare
  _Rule(['doctor', 'physician', 'surgeon', 'nurse', 'midwife', 'medical'],
      Icons.medical_services),
  _Rule(['dentist', 'dental'], Icons.medical_information),
  _Rule(['pharmacist', 'pharmacy'], Icons.local_pharmacy),
  _Rule(['veterinar', 'vet '], Icons.pets),
  _Rule(['psycholog', 'therapist', 'counsel'], Icons.psychology),

  // Education
  _Rule(['teacher', 'professor', 'instructor', 'lecturer', 'tutor'],
      Icons.school),
  _Rule(['educator', 'principal', 'headmaster'], Icons.account_balance),

  // Tech
  _Rule(['engineer', 'developer', 'programmer', 'software', 'architect'],
      Icons.code),
  _Rule(['data scientist', 'data analyst', 'analyst'], Icons.analytics),
  _Rule(['designer', 'ux ', 'ui ', 'graphic'], Icons.palette),
  _Rule(['technician', 'mechanic', 'electrician', 'repair'],
      Icons.build),
  _Rule(['it support', 'helpdesk', 'technician it'], Icons.computer),

  // Trades
  _Rule(['plumber', 'pipe'], Icons.plumbing),
  _Rule(['carpenter', 'wood', 'joiner'], Icons.carpenter),
  _Rule(['electrician', 'electrical'], Icons.electrical_services),
  _Rule(['welder', 'welding', 'machinist'], Icons.hardware),
  _Rule(['mason', 'bricklayer', 'construction', 'builder'], Icons.construction),
  _Rule(['painter', 'decorator'], Icons.format_paint),
  _Rule(['tailor', 'seamstress', 'garment'], Icons.checkroom),

  // Food / services
  _Rule(['chef', 'cook', 'baker', 'pastry'], Icons.restaurant),
  _Rule(['waiter', 'waitress', 'server', 'barista'], Icons.room_service),
  _Rule(['bartender', 'bar '], Icons.local_bar),
  _Rule(['hotel', 'concierge', 'reception'], Icons.hotel),

  // Sales / admin
  _Rule(['sales', 'salesperson', 'shop', 'store', 'cashier', 'vendor'],
      Icons.storefront),
  _Rule(['clerk', 'secretary', 'assistant', 'administrative'], Icons.folder),
  _Rule(['accountant', 'auditor', 'bookkeeper'], Icons.calculate),
  _Rule(['lawyer', 'attorney', 'judge', 'legal'], Icons.gavel),
  _Rule(['manager', 'director', 'chief', 'head of', 'supervisor', 'lead'],
      Icons.business_center),
  _Rule(['ceo', 'cto', 'cfo', 'founder', 'executive'], Icons.workspace_premium),

  // Public / safety
  _Rule(['police', 'officer', 'security', 'guard'], Icons.local_police),
  _Rule(['firefighter', 'fire '], Icons.local_fire_department),
  _Rule(['soldier', 'army', 'military'], Icons.military_tech),

  // Agriculture / nature
  _Rule(['farmer', 'agricult', 'gardener', 'grower'], Icons.agriculture),
  _Rule(['fisher', 'fish '], Icons.set_meal),
  _Rule(['forest', 'ranger', 'park'], Icons.park),

  // Media / creative
  _Rule(['journalist', 'reporter', 'editor'], Icons.edit_note),
  _Rule(['photographer', 'camera'], Icons.photo_camera),
  _Rule(['musician', 'singer', 'composer'], Icons.music_note),
  _Rule(['actor', 'actress', 'theater'], Icons.theater_comedy),
  _Rule(['writer', 'author'], Icons.menu_book),

  // Cleaning / elementary
  _Rule(['cleaner', 'janitor', 'housekeeper'], Icons.cleaning_services),
  _Rule(['porter', 'laborer', 'helper', 'worker'], Icons.engineering),
  _Rule(['barber', 'hairdresser', 'beauty'], Icons.content_cut),
];

/// Resolve an icon for a job title. Never returns null.
IconData iconForJobTitle(String? title) {
  if (title == null || title.trim().isEmpty) return Icons.work_outline;
  final t = ' ${title.toLowerCase()} ';
  for (final rule in _rules) {
    for (final kw in rule.keywords) {
      if (t.contains(kw)) return rule.icon;
    }
  }
  return Icons.work_outline;
}