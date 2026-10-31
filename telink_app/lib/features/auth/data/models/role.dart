class RoleOption {
  final String value;
  final String label;
  final String category; // 'personal' | 'entity'
  const RoleOption(this.value, this.label, [this.category = 'personal']);
}

const kRoles = <RoleOption>[
  RoleOption('student', 'Student', 'personal'),
  RoleOption('employee', 'Employee', 'personal'),
  RoleOption('freelancer', 'Freelancer', 'personal'),
  RoleOption('entrepreneur', 'Entrepreneur', 'personal'),
  RoleOption('investor', 'Investor', 'personal'),
  RoleOption('personal_use', 'Personal use', 'personal'),
  RoleOption('organization', 'Organization', 'entity'),
  RoleOption('company', 'Company', 'entity'),
  RoleOption('government', 'Government', 'entity'),
];