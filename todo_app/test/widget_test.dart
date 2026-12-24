import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:todo_app/main.dart';

void main() {
  testWidgets('wide login screen renders without layout exceptions', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 720);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const EmployeeManagementApp());

    expect(find.text('Great teams start\nwith great people.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('validates sign-in and opens the employee dashboard', (
    tester,
  ) async {
    await tester.pumpWidget(const EmployeeManagementApp());

    await tester.enterText(
      find.byKey(const ValueKey('login-email')),
      'invalid',
    );
    await tester.enterText(
      find.byKey(const ValueKey('login-password')),
      'short',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in')));
    await tester.pumpAndSettle();
    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(
      find.text('Password must be at least 6 characters.'),
      findsOneWidget,
    );

    await tester.enterText(
      find.byKey(const ValueKey('login-email')),
      'alex@northstar.com',
    );
    await tester.enterText(
      find.byKey(const ValueKey('login-password')),
      'people123',
    );
    await tester.tap(find.byKey(const ValueKey('sign-in')));
    await tester.pumpAndSettle();

    expect(find.text('Dashboard'), findsOneWidget);
    expect(find.text('5'), findsWidgets);
    expect(find.text('Your people'), findsOneWidget);
  });

  testWidgets('adds, edits, and removes an employee', (tester) async {
    await tester.pumpWidget(const EmployeeManagementApp());
    await tester.tap(find.byKey(const ValueKey('sign-in')));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Add employee').first);
    await tester.pumpAndSettle();
    expect(find.text('Employee information'), findsOneWidget);

    await tester.ensureVisible(find.byKey(const ValueKey('save-employee')));
    await tester.tap(find.byKey(const ValueKey('save-employee')));
    await tester.pumpAndSettle();
    expect(find.text('Enter the employee’s full name.'), findsOneWidget);

    await tester.enterText(
      find.byKey(const ValueKey('employee-name')),
      'Avery Brooks',
    );
    await tester.enterText(
      find.byKey(const ValueKey('employee-email')),
      'avery@northstar.com',
    );
    await tester.enterText(
      find.byKey(const ValueKey('employee-phone')),
      '4155550123',
    );
    await tester.ensureVisible(find.byKey(const ValueKey('skill-Leadership')));
    await tester.tap(find.byKey(const ValueKey('skill-Leadership')));
    await tester.ensureVisible(find.byKey(const ValueKey('save-employee')));
    await tester.tap(find.byKey(const ValueKey('save-employee')));
    await tester.pumpAndSettle();

    expect(
      find.text('Avery Brooks has been added to your team.'),
      findsOneWidget,
    );
    await tester.tap(find.text('People'));
    await tester.pumpAndSettle();
    expect(find.text('6 team members'), findsOneWidget);
    expect(find.text('Avery Brooks'), findsOneWidget);

    await tester.ensureVisible(find.text('Avery Brooks'));
    await tester.tap(find.text('Avery Brooks'));
    await tester.pumpAndSettle();
    expect(find.text('Employee details'), findsOneWidget);
    await tester.ensureVisible(find.text('Edit employee'));
    await tester.tap(find.text('Edit employee'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const ValueKey('employee-name')),
      'Avery Stone',
    );
    await tester.ensureVisible(find.byKey(const ValueKey('save-employee')));
    await tester.tap(find.byKey(const ValueKey('save-employee')));
    await tester.pumpAndSettle();
    expect(find.text('Avery Stone'), findsOneWidget);

    await tester.ensureVisible(find.text('Remove').first);
    await tester.tap(find.text('Remove').first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Remove').last);
    await tester.pumpAndSettle();
    expect(find.text('Avery Stone'), findsNothing);
    expect(find.text('5 team members'), findsOneWidget);
  });

  testWidgets('settings expose preference controls and save feedback', (
    tester,
  ) async {
    await tester.pumpWidget(const EmployeeManagementApp());
    await tester.tap(find.byKey(const ValueKey('sign-in')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Settings'));
    await tester.pumpAndSettle();

    expect(find.text('Preferences'), findsOneWidget);
    expect(find.text('Email updates'), findsOneWidget);
    expect(find.text('Default landing page'), findsOneWidget);
    await tester.ensureVisible(find.text('Save preferences'));
    await tester.tap(find.text('Save preferences'));
    await tester.pump();
    expect(find.text('Your preferences are saved.'), findsOneWidget);
  });
}
