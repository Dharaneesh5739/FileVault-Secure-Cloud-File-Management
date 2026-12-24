import 'package:material_ui/material_ui.dart';

class Employee {
  const Employee({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.department,
    required this.role,
    required this.employmentType,
    required this.joinDate,
    required this.shiftStart,
    required this.skills,
    required this.isActive,
    required this.isRemote,
  });

  final String id;
  final String name;
  final String email;
  final String phone;
  final String department;
  final String role;
  final String employmentType;
  final DateTime joinDate;
  final TimeOfDay shiftStart;
  final List<String> skills;
  final bool isActive;
  final bool isRemote;

  Employee copyWith({
    String? name,
    String? email,
    String? phone,
    String? department,
    String? role,
    String? employmentType,
    DateTime? joinDate,
    TimeOfDay? shiftStart,
    List<String>? skills,
    bool? isActive,
    bool? isRemote,
  }) {
    return Employee(
      id: id,
      name: name ?? this.name,
      email: email ?? this.email,
      phone: phone ?? this.phone,
      department: department ?? this.department,
      role: role ?? this.role,
      employmentType: employmentType ?? this.employmentType,
      joinDate: joinDate ?? this.joinDate,
      shiftStart: shiftStart ?? this.shiftStart,
      skills: skills ?? this.skills,
      isActive: isActive ?? this.isActive,
      isRemote: isRemote ?? this.isRemote,
    );
  }
}
