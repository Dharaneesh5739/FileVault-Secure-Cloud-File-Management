import 'package:material_ui/material_ui.dart';

import 'employee.dart';

const _ink = Color(0xFF19263D);
const _muted = Color(0xFF7C8798);
const _blue = Color(0xFF4169D8);
const _canvas = Color(0xFFF5F7FB);
const _line = Color(0xFFE9EDF4);

void main() {
  runApp(const EmployeeManagementApp());
}

class EmployeeManagementApp extends StatelessWidget {
  const EmployeeManagementApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Peopleboard',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: _canvas,
        colorScheme: ColorScheme.fromSeed(
          seedColor: _blue,
          surface: Colors.white,
        ),
        textTheme: Theme.of(context).textTheme
            .apply(bodyColor: _ink, displayColor: _ink),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 15,
            vertical: 15,
          ),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: _line),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: _line),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: _blue, width: 1.5),
          ),
        ),
      ),
      home: const LoginScreen(),
    );
  }
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController(text: 'alex@northstar.com');
  final _passwordController = TextEditingController(text: 'people123');
  bool _hidePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _signIn() {
    if (!_formKey.currentState!.validate()) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => EmployeeHome(userEmail: _emailController.text.trim()),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= 820;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1050),
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(26),
                  boxShadow: [
                    BoxShadow(
                      color: _ink.withValues(alpha: .08),
                      blurRadius: 40,
                      offset: const Offset(0, 18),
                    ),
                  ],
                ),
                child: wide
                    ? Row(
                        children: [
                          const Expanded(child: _LoginWelcome()),
                          Expanded(child: _loginForm()),
                        ],
                      )
                    : _loginForm(),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _loginForm() {
    return Padding(
      padding: const EdgeInsets.all(36),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (MediaQuery.sizeOf(context).width < 820) ...[
              const _Brand(),
              const SizedBox(height: 32),
            ],
            const Text(
              'Welcome back',
              style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            const Text(
              'Sign in to pick up where your team left off.',
              style: TextStyle(color: _muted, height: 1.5),
            ),
            const SizedBox(height: 28),
            const _FieldLabel('Work email'),
            const SizedBox(height: 8),
            TextFormField(
              key: const ValueKey('login-email'),
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              decoration: const InputDecoration(
                hintText: 'you@company.com',
                prefixIcon: Icon(Icons.mail_outline),
              ),
              validator: (value) {
                final email = value?.trim() ?? '';
                if (email.isEmpty) return 'Enter your work email.';
                if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
                  return 'Enter a valid email address.';
                }
                return null;
              },
            ),
            const SizedBox(height: 18),
            const _FieldLabel('Password'),
            const SizedBox(height: 8),
            TextFormField(
              key: const ValueKey('login-password'),
              controller: _passwordController,
              obscureText: _hidePassword,
              autofillHints: const [AutofillHints.password],
              decoration: InputDecoration(
                hintText: 'At least 6 characters',
                prefixIcon: const Icon(Icons.lock_outline),
                suffixIcon: IconButton(
                  tooltip: _hidePassword ? 'Show password' : 'Hide password',
                  onPressed: () =>
                      setState(() => _hidePassword = !_hidePassword),
                  icon: Icon(
                    _hidePassword
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                  ),
                ),
              ),
              validator: (value) {
                if ((value ?? '').length < 6) {
                  return 'Password must be at least 6 characters.';
                }
                return null;
              },
              onFieldSubmitted: (_) => _signIn(),
            ),
            const SizedBox(height: 24),
            FilledButton(
              key: const ValueKey('sign-in'),
              onPressed: _signIn,
              style: FilledButton.styleFrom(
                minimumSize: const Size.fromHeight(52),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: const Text('Sign in'),
            ),
            const SizedBox(height: 20),
            const Center(
              child: Text(
                'Demo access · alex@northstar.com / people123',
                textAlign: TextAlign.center,
                style: TextStyle(color: _muted, fontSize: 12),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LoginWelcome extends StatelessWidget {
  const _LoginWelcome();

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 535),
      padding: const EdgeInsets.all(42),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF3153B6), Color(0xFF6486E9)],
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _Brand(light: true),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: .14),
              borderRadius: BorderRadius.circular(16),
            ),
            child: const Icon(
              Icons.groups_2_outlined,
              size: 31,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 24),
          const Text(
            'Great teams start\nwith great people.',
            style: TextStyle(
              color: Colors.white,
              fontSize: 34,
              height: 1.18,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'One clear place to care for your people, '
            'celebrate progress, and make work feel a little easier.',
            style: TextStyle(
              color: Colors.white.withValues(alpha: .82),
              height: 1.6,
              fontSize: 15,
            ),
          ),
          const Row(
            children: [
              Icon(Icons.verified_outlined, color: Colors.white, size: 17),
              SizedBox(width: 8),
              Flexible(
                child: Text(
                  'A calmer way to manage your team',
                  style: TextStyle(color: Colors.white, fontSize: 13),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Brand extends StatelessWidget {
  const _Brand({this.light = false});

  final bool light;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 35,
          height: 35,
          decoration: BoxDecoration(
            color: light ? Colors.white : _blue,
            borderRadius: BorderRadius.circular(11),
          ),
          child: Icon(
            Icons.hub_outlined,
            size: 21,
            color: light ? _blue : Colors.white,
          ),
        ),
        const SizedBox(width: 11),
        Text(
          'peopleboard',
          style: TextStyle(
            color: light ? Colors.white : _ink,
            fontSize: 19,
            fontWeight: FontWeight.w800,
            letterSpacing: -.5,
          ),
        ),
      ],
    );
  }
}

class EmployeeHome extends StatefulWidget {
  const EmployeeHome({required this.userEmail, super.key});

  final String userEmail;

  @override
  State<EmployeeHome> createState() => _EmployeeHomeState();
}

class _EmployeeHomeState extends State<EmployeeHome> {
  int _tabIndex = 0;
  final List<Employee> _employees = _sampleEmployees();

  String get _tabTitle => switch (_tabIndex) {
    0 => 'Dashboard',
    1 => 'Employees',
    _ => 'Settings',
  };

  Future<void> _addEmployee() async {
    final employee = await Navigator.of(context).push<Employee>(
      MaterialPageRoute(builder: (_) => const EmployeeFormScreen()),
    );
    if (!mounted || employee == null) return;
    setState(() => _employees.add(employee));
    _showMessage('${employee.name} has been added to your team.');
  }

  Future<void> _openEmployee(Employee employee) async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => EmployeeDetailsScreen(
          employee: employee,
          onUpdated: _updateEmployee,
          onDeleted: _deleteEmployee,
        ),
      ),
    );
  }

  void _updateEmployee(Employee updated) {
    final index = _employees.indexWhere(
      (employee) => employee.id == updated.id,
    );
    if (index < 0) return;
    setState(() => _employees[index] = updated);
    _showMessage('Employee details saved.');
  }

  void _deleteEmployee(String id) {
    final employee = _employees.firstWhere((item) => item.id == id);
    setState(() => _employees.removeWhere((item) => item.id == id));
    _showMessage('${employee.name} was removed from your team.');
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  void _signOut() {
    Navigator.of(context).pushAndRemoveUntil<void>(
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (_) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= 900;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: _canvas,
        surfaceTintColor: _canvas,
        titleSpacing: wide ? 28 : 18,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _tabTitle,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: _ink,
              ),
            ),
            if (wide)
              const Text(
                'Your people, all in one place',
                style: TextStyle(color: _muted, fontSize: 12),
              ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Notifications',
            onPressed: () => _showMessage('You are all caught up.'),
            icon: const Icon(Icons.notifications_none_rounded),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 20, left: 7),
            child: CircleAvatar(
              radius: 18,
              backgroundColor: const Color(0xFFE3EAFE),
              child: Text(
                _initials(widget.userEmail.split('@').first),
                style: const TextStyle(
                  color: _blue,
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ),
        ],
      ),
      body: Row(
        children: [
          if (wide)
            _Sidebar(
              selectedIndex: _tabIndex,
              onSelected: (index) => setState(() => _tabIndex = index),
              onSignOut: _signOut,
            ),
          Expanded(
            child: _tabIndex == 0
                ? DashboardScreen(
                    employees: _employees,
                    onAdd: _addEmployee,
                    onOpen: _openEmployee,
                    onSeeAll: () => setState(() => _tabIndex = 1),
                  )
                : _tabIndex == 1
                ? EmployeeListScreen(
                    employees: _employees,
                    onAdd: _addEmployee,
                    onOpen: _openEmployee,
                    onUpdated: _updateEmployee,
                    onDelete: _deleteEmployee,
                  )
                : SettingsScreen(
                    userEmail: widget.userEmail,
                    onSignOut: _signOut,
                  ),
          ),
        ],
      ),
      bottomNavigationBar: wide
          ? null
          : NavigationBar(
              selectedIndex: _tabIndex,
              onDestinationSelected: (index) =>
                  setState(() => _tabIndex = index),
              destinations: const [
                NavigationDestination(
                  icon: Icon(Icons.space_dashboard_outlined),
                  selectedIcon: Icon(Icons.space_dashboard_rounded),
                  label: 'Home',
                ),
                NavigationDestination(
                  icon: Icon(Icons.people_outline_rounded),
                  selectedIcon: Icon(Icons.people_rounded),
                  label: 'People',
                ),
                NavigationDestination(
                  icon: Icon(Icons.settings_outlined),
                  selectedIcon: Icon(Icons.settings_rounded),
                  label: 'Settings',
                ),
              ],
            ),
    );
  }
}

class _Sidebar extends StatelessWidget {
  const _Sidebar({
    required this.selectedIndex,
    required this.onSelected,
    required this.onSignOut,
  });

  final int selectedIndex;
  final ValueChanged<int> onSelected;
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 235,
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(right: BorderSide(color: _line)),
      ),
      padding: const EdgeInsets.fromLTRB(17, 20, 17, 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.fromLTRB(7, 0, 0, 36),
            child: _Brand(),
          ),
          const Padding(
            padding: EdgeInsets.only(left: 12, bottom: 10),
            child: Text(
              'WORKSPACE',
              style: TextStyle(
                fontSize: 10,
                letterSpacing: 1.2,
                fontWeight: FontWeight.w800,
                color: _muted,
              ),
            ),
          ),
          _NavItem(
            icon: Icons.space_dashboard_outlined,
            label: 'Dashboard',
            selected: selectedIndex == 0,
            onTap: () => onSelected(0),
          ),
          _NavItem(
            icon: Icons.people_outline_rounded,
            label: 'Employees',
            selected: selectedIndex == 1,
            onTap: () => onSelected(1),
          ),
          const Padding(
            padding: EdgeInsets.fromLTRB(12, 27, 0, 10),
            child: Text(
              'PREFERENCES',
              style: TextStyle(
                fontSize: 10,
                letterSpacing: 1.2,
                fontWeight: FontWeight.w800,
                color: _muted,
              ),
            ),
          ),
          _NavItem(
            icon: Icons.settings_outlined,
            label: 'Settings',
            selected: selectedIndex == 2,
            onTap: () => onSelected(2),
          ),
          const Spacer(),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFF4F6FC),
              borderRadius: BorderRadius.circular(15),
            ),
            child: const Row(
              children: [
                Icon(Icons.lightbulb_outline, color: _blue, size: 20),
                SizedBox(width: 9),
                Expanded(
                  child: Text(
                    'Good teams grow together.',
                    style: TextStyle(fontSize: 12, height: 1.4),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          TextButton.icon(
            onPressed: onSignOut,
            icon: const Icon(Icons.logout_rounded, size: 17),
            label: const Text('Sign out'),
          ),
        ],
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(11),
        child: ListTile(
          selected: selected,
          onTap: onTap,
          dense: true,
          minLeadingWidth: 25,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(11),
          ),
          selectedTileColor: const Color(0xFFEEF2FF),
          leading: Icon(icon, size: 20, color: selected ? _blue : _muted),
          title: Text(
            label,
            style: TextStyle(
              fontSize: 13,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: selected ? _blue : _ink,
            ),
          ),
        ),
      ),
    );
  }
}

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({
    required this.employees,
    required this.onAdd,
    required this.onOpen,
    required this.onSeeAll,
    super.key,
  });

  final List<Employee> employees;
  final VoidCallback onAdd;
  final ValueChanged<Employee> onOpen;
  final VoidCallback onSeeAll;

  @override
  Widget build(BuildContext context) {
    final activeCount = employees.where((employee) => employee.isActive).length;
    final departments = employees
        .map((employee) => employee.department)
        .toSet();
    final recent = employees.reversed.take(4).toList();
    return _PageScroll(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _WelcomeBanner(onAdd: onAdd, employeeCount: employees.length),
          const SizedBox(height: 22),
          Wrap(
            spacing: 14,
            runSpacing: 14,
            children: [
              _StatCard(
                label: 'Total employees',
                value: '${employees.length}',
                detail: 'Across your whole team',
                icon: Icons.people_alt_outlined,
                tint: const Color(0xFFEAF0FF),
                color: _blue,
              ),
              _StatCard(
                label: 'Active today',
                value: '$activeCount',
                detail: 'Ready to make an impact',
                icon: Icons.bolt_rounded,
                tint: const Color(0xFFE5F7F1),
                color: const Color(0xFF15966F),
              ),
              _StatCard(
                label: 'Departments',
                value: '${departments.length}',
                detail: 'Different teams at work',
                icon: Icons.grid_view_rounded,
                tint: const Color(0xFFFFF3E4),
                color: const Color(0xFFDB8A25),
              ),
            ],
          ),
          const SizedBox(height: 28),
          Row(
            children: [
              const Expanded(
                child: _SectionHeading(
                  title: 'Your people',
                  subtitle: 'A quick look at the team',
                ),
              ),
              TextButton(onPressed: onSeeAll, child: const Text('View all')),
            ],
          ),
          const SizedBox(height: 12),
          if (recent.isEmpty)
            const _EmptyState(
              icon: Icons.group_add_outlined,
              title: 'Your team starts here',
              message: 'Add your first employee to get started.',
            )
          else
            ...recent.map(
              (employee) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _EmployeeRow(
                  employee: employee,
                  onTap: () => onOpen(employee),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _WelcomeBanner extends StatelessWidget {
  const _WelcomeBanner({required this.onAdd, required this.employeeCount});

  final VoidCallback onAdd;
  final int employeeCount;

  @override
  Widget build(BuildContext context) {
    final firstName = TimeOfDay.now().hour < 12
        ? 'Good morning'
        : TimeOfDay.now().hour < 18
        ? 'Good afternoon'
        : 'Good evening';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(25, 24, 20, 23),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(19),
        gradient: const LinearGradient(
          colors: [Color(0xFF3557BC), Color(0xFF6483E3)],
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
        ),
      ),
      child: Wrap(
        alignment: WrapAlignment.spaceBetween,
        crossAxisAlignment: WrapCrossAlignment.center,
        runSpacing: 18,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '$firstName, Alex 👋',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 23,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 7),
              Text(
                employeeCount == 0
                    ? 'A fresh start for your team. Add your first person.'
                    : 'Your team is doing great. You have $employeeCount '
                          '${employeeCount == 1 ? 'person' : 'people'} on board.',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: .86),
                  fontSize: 13,
                ),
              ),
            ],
          ),
          FilledButton.icon(
            onPressed: onAdd,
            style: FilledButton.styleFrom(
              foregroundColor: _blue,
              backgroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 14),
            ),
            icon: const Icon(Icons.add, size: 19),
            label: const Text('Add employee'),
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.label,
    required this.value,
    required this.detail,
    required this.icon,
    required this.tint,
    required this.color,
  });

  final String label;
  final String value;
  final String detail;
  final IconData icon;
  final Color tint;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final width =
        (MediaQuery.sizeOf(context).width -
            (MediaQuery.sizeOf(context).width >= 900 ? 340 : 70)) /
        3;
    return Container(
      width: width.clamp(205, 340),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  label,
                  style: const TextStyle(
                    color: _muted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: tint,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, size: 18, color: color),
              ),
            ],
          ),
          const SizedBox(height: 13),
          Text(
            value,
            style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 4),
          Text(detail, style: const TextStyle(color: _muted, fontSize: 11)),
        ],
      ),
    );
  }
}

class EmployeeListScreen extends StatefulWidget {
  const EmployeeListScreen({
    required this.employees,
    required this.onAdd,
    required this.onOpen,
    required this.onUpdated,
    required this.onDelete,
    super.key,
  });

  final List<Employee> employees;
  final VoidCallback onAdd;
  final ValueChanged<Employee> onOpen;
  final ValueChanged<Employee> onUpdated;
  final ValueChanged<String> onDelete;

  @override
  State<EmployeeListScreen> createState() => _EmployeeListScreenState();
}

class _EmployeeListScreenState extends State<EmployeeListScreen> {
  final _searchController = TextEditingController();
  String _department = 'All departments';
  String _status = 'All';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final departments = <String>{
      'All departments',
      ...widget.employees.map((employee) => employee.department),
    }.toList();
    final selectedDepartment = departments.contains(_department)
        ? _department
        : 'All departments';
    final query = _searchController.text.trim().toLowerCase();
    final filtered = widget.employees.where((employee) {
      final matchesQuery =
          query.isEmpty ||
          employee.name.toLowerCase().contains(query) ||
          employee.email.toLowerCase().contains(query) ||
          employee.role.toLowerCase().contains(query);
      final matchesDepartment =
          selectedDepartment == 'All departments' ||
          employee.department == selectedDepartment;
      final matchesStatus =
          _status == 'All' ||
          (_status == 'Active' && employee.isActive) ||
          (_status == 'Inactive' && !employee.isActive);
      return matchesQuery && matchesDepartment && matchesStatus;
    }).toList();

    return _PageScroll(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  '${widget.employees.length} team members',
                  style: const TextStyle(color: _muted, fontSize: 13),
                ),
              ),
              FilledButton.icon(
                onPressed: widget.onAdd,
                icon: const Icon(Icons.add, size: 19),
                label: const Text('Add employee'),
              ),
            ],
          ),
          const SizedBox(height: 19),
          Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: Colors.white,
              border: Border.all(color: _line),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Column(
              children: [
                TextField(
                  key: const ValueKey('employee-search'),
                  controller: _searchController,
                  onChanged: (_) => setState(() {}),
                  decoration: const InputDecoration(
                    hintText: 'Search by name, role, or email',
                    prefixIcon: Icon(Icons.search_rounded),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 12,
                  runSpacing: 10,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    SizedBox(
                      width: 220,
                      child: DropdownButtonFormField<String>(
                        key: const ValueKey('department-filter'),
                        initialValue: selectedDepartment,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Department',
                          isDense: true,
                        ),
                        items: departments
                            .map(
                              (department) => DropdownMenuItem(
                                value: department,
                                child: Text(
                                  department,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            )
                            .toList(),
                        onChanged: (value) => setState(
                          () => _department = value ?? 'All departments',
                        ),
                      ),
                    ),
                    SegmentedButton<String>(
                      segments: const [
                        ButtonSegment(value: 'All', label: Text('All')),
                        ButtonSegment(value: 'Active', label: Text('Active')),
                        ButtonSegment(
                          value: 'Inactive',
                          label: Text('Inactive'),
                        ),
                      ],
                      selected: {_status},
                      showSelectedIcon: false,
                      onSelectionChanged: (selection) =>
                          setState(() => _status = selection.first),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 17),
          if (filtered.isEmpty)
            const _EmptyState(
              icon: Icons.person_search_outlined,
              title: 'No employees found',
              message: 'Try adjusting your search or filters.',
            )
          else
            ...filtered.map(
              (employee) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _EmployeeRow(
                  employee: employee,
                  onTap: () => widget.onOpen(employee),
                  onMore: () => _showActions(employee),
                  showDepartment: true,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Future<void> _showActions(Employee employee) async {
    final action = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 3, 16, 18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: _Avatar(employee: employee, size: 44),
                title: Text(
                  employee.name,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: Text(employee.role),
              ),
              const Divider(),
              ListTile(
                leading: const Icon(Icons.person_outline),
                title: const Text('View details'),
                onTap: () => Navigator.pop(context, 'details'),
              ),
              ListTile(
                leading: const Icon(Icons.edit_outlined),
                title: const Text('Edit employee'),
                onTap: () => Navigator.pop(context, 'edit'),
              ),
              ListTile(
                leading: const Icon(Icons.person_remove_outlined),
                title: const Text('Remove employee'),
                textColor: const Color(0xFFC44C55),
                iconColor: const Color(0xFFC44C55),
                onTap: () => Navigator.pop(context, 'delete'),
              ),
            ],
          ),
        ),
      ),
    );
    if (!mounted || action == null) return;
    if (action == 'details') {
      widget.onOpen(employee);
    } else if (action == 'edit') {
      final updated = await Navigator.of(context).push<Employee>(
        MaterialPageRoute(
          builder: (_) => EmployeeFormScreen(employee: employee),
        ),
      );
      if (updated != null && mounted) {
        widget.onUpdated(updated);
      }
    } else if (action == 'delete') {
      final confirmed = await _confirmDelete(context, employee.name);
      if (confirmed && mounted) widget.onDelete(employee.id);
    }
  }
}

class EmployeeFormScreen extends StatefulWidget {
  const EmployeeFormScreen({this.employee, super.key});

  final Employee? employee;

  @override
  State<EmployeeFormScreen> createState() => _EmployeeFormScreenState();
}

class _EmployeeFormScreenState extends State<EmployeeFormScreen> {
  static const _departments = [
    'Engineering',
    'Design',
    'Product',
    'Marketing',
    'People',
    'Operations',
  ];
  static const _roles = [
    'Software Engineer',
    'Product Designer',
    'Product Manager',
    'Marketing Specialist',
    'People Partner',
    'Operations Lead',
  ];
  static const _skillOptions = [
    'Communication',
    'Leadership',
    'Problem solving',
    'Project planning',
    'Data analysis',
    'Customer care',
  ];

  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameController;
  late final TextEditingController _emailController;
  late final TextEditingController _phoneController;
  late String _department;
  late String _role;
  late String _employmentType;
  late DateTime _joinDate;
  late TimeOfDay _shiftStart;
  late Set<String> _skills;
  late bool _isActive;
  late bool _isRemote;

  bool get _editing => widget.employee != null;

  @override
  void initState() {
    super.initState();
    final employee = widget.employee;
    _nameController = TextEditingController(text: employee?.name ?? '');
    _emailController = TextEditingController(text: employee?.email ?? '');
    _phoneController = TextEditingController(text: employee?.phone ?? '');
    _department = employee?.department ?? _departments.first;
    _role = employee?.role ?? _roles.first;
    _employmentType = employee?.employmentType ?? 'Full-time';
    _joinDate = employee?.joinDate ?? DateTime.now();
    _shiftStart = employee?.shiftStart ?? const TimeOfDay(hour: 9, minute: 0);
    _skills = {...?employee?.skills};
    _isActive = employee?.isActive ?? true;
    _isRemote = employee?.isRemote ?? false;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    final previous = widget.employee;
    Navigator.of(context).pop(
      Employee(
        id: previous?.id ?? 'EMP-${DateTime.now().microsecondsSinceEpoch}',
        name: _nameController.text.trim(),
        email: _emailController.text.trim(),
        phone: _phoneController.text.trim(),
        department: _department,
        role: _role,
        employmentType: _employmentType,
        joinDate: _joinDate,
        shiftStart: _shiftStart,
        skills: _skillOptions.where(_skills.contains).toList(),
        isActive: _isActive,
        isRemote: _isRemote,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: _canvas,
        title: Text(_editing ? 'Edit employee' : 'Add employee'),
      ),
      body: _PageScroll(
        maxWidth: 800,
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _SectionHeading(
                title: 'Employee information',
                subtitle: 'Add the details that help your team stay connected.',
              ),
              const SizedBox(height: 18),
              _FormCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _formField(
                      label: 'Full name',
                      child: TextFormField(
                        key: const ValueKey('employee-name'),
                        controller: _nameController,
                        textCapitalization: TextCapitalization.words,
                        decoration: const InputDecoration(
                          hintText: 'e.g. Taylor Morgan',
                          prefixIcon: Icon(Icons.person_outline),
                        ),
                        validator: (value) => (value?.trim().isEmpty ?? true)
                            ? 'Enter the employee’s full name.'
                            : null,
                      ),
                    ),
                    const SizedBox(height: 16),
                    _formField(
                      label: 'Work email',
                      child: TextFormField(
                        key: const ValueKey('employee-email'),
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(
                          hintText: 'name@company.com',
                          prefixIcon: Icon(Icons.mail_outline),
                        ),
                        validator: (value) {
                          final email = value?.trim() ?? '';
                          if (email.isEmpty) return 'Enter a work email.';
                          if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
                              .hasMatch(email)) {
                            return 'Enter a valid email address.';
                          }
                          return null;
                        },
                      ),
                    ),
                    const SizedBox(height: 16),
                    _formField(
                      label: 'Phone number',
                      child: TextFormField(
                        key: const ValueKey('employee-phone'),
                        controller: _phoneController,
                        keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(
                          hintText: '+1 (555) 000-0000',
                          prefixIcon: Icon(Icons.phone_outlined),
                        ),
                        validator: (value) {
                          final phone = value?.trim() ?? '';
                          if (phone.isEmpty) return 'Enter a phone number.';
                          if (phone.replaceAll(RegExp(r'\D'), '').length < 7) {
                            return 'Enter at least 7 digits.';
                          }
                          return null;
                        },
                      ),
                    ),
                    const SizedBox(height: 16),
                    _formField(
                      label: 'Department',
                      child: DropdownButtonFormField<String>(
                        key: const ValueKey('employee-department'),
                        initialValue: _department,
                        decoration: const InputDecoration(
                          prefixIcon: Icon(Icons.apartment_outlined),
                        ),
                        items: _departments
                            .map(
                              (item) => DropdownMenuItem(
                                value: item,
                                child: Text(item),
                              ),
                            )
                            .toList(),
                        onChanged: (value) {
                          if (value != null) {
                            setState(() => _department = value);
                          }
                        },
                      ),
                    ),
                    const SizedBox(height: 16),
                    _formField(
                      label: 'Job title',
                      child: DropdownButtonFormField<String>(
                        key: const ValueKey('employee-role'),
                        initialValue: _role,
                        decoration: const InputDecoration(
                          prefixIcon: Icon(Icons.work_outline),
                        ),
                        items: _roles
                            .map(
                              (item) => DropdownMenuItem(
                                value: item,
                                child: Text(item),
                              ),
                            )
                            .toList(),
                        onChanged: (value) {
                          if (value != null) setState(() => _role = value);
                        },
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              const _SectionHeading(
                title: 'Work preferences',
                subtitle: 'A few details that make the first day feel right.',
              ),
              const SizedBox(height: 18),
              _FormCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const _FieldLabel('Employment type'),
                    const SizedBox(height: 6),
                    RadioGroup<String>(
                      groupValue: _employmentType,
                      onChanged: (value) {
                        if (value != null) {
                          setState(() => _employmentType = value);
                        }
                      },
                      child: Wrap(
                        spacing: 4,
                        runSpacing: 2,
                        children: ['Full-time', 'Part-time', 'Contract']
                            .map(
                              (type) => SizedBox(
                                width: 155,
                                child: RadioListTile<String>(
                                  value: type,
                                  title: Text(
                                    type,
                                    style: const TextStyle(fontSize: 13),
                                  ),
                                  contentPadding: EdgeInsets.zero,
                                  dense: true,
                                ),
                              ),
                            )
                            .toList(),
                      ),
                    ),
                    const SizedBox(height: 14),
                    const _FieldLabel('First day'),
                    const SizedBox(height: 8),
                    _PickerButton(
                      icon: Icons.calendar_month_outlined,
                      label: _formatDate(_joinDate),
                      key: const ValueKey('join-date-picker'),
                      onTap: () async {
                        final selected = await showDatePicker(
                          context: context,
                          initialDate: _joinDate,
                          firstDate: DateTime(2000),
                          lastDate: DateTime(2100),
                        );
                        if (selected != null) {
                          setState(() => _joinDate = selected);
                        }
                      },
                    ),
                    const SizedBox(height: 15),
                    const _FieldLabel('Usual start time'),
                    const SizedBox(height: 8),
                    _PickerButton(
                      icon: Icons.schedule_outlined,
                      label: _shiftStart.format(context),
                      key: const ValueKey('shift-time-picker'),
                      onTap: () async {
                        final selected = await showTimePicker(
                          context: context,
                          initialTime: _shiftStart,
                        );
                        if (selected != null) {
                          setState(() => _shiftStart = selected);
                        }
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              const _SectionHeading(
                title: 'Skills & status',
                subtitle: 'Choose a few strengths and set work availability.',
              ),
              const SizedBox(height: 18),
              _FormCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const _FieldLabel('Skills'),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 0,
                      children: _skillOptions.map((skill) {
                        return SizedBox(
                          width: 205,
                          child: CheckboxListTile(
                            key: ValueKey('skill-$skill'),
                            value: _skills.contains(skill),
                            onChanged: (checked) => setState(() {
                              if (checked ?? false) {
                                _skills.add(skill);
                              } else {
                                _skills.remove(skill);
                              }
                            }),
                            title: Text(
                              skill,
                              style: const TextStyle(fontSize: 13),
                            ),
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            controlAffinity: ListTileControlAffinity.leading,
                          ),
                        );
                      }).toList(),
                    ),
                    const Divider(height: 26),
                    SwitchListTile(
                      key: const ValueKey('employee-active'),
                      value: _isActive,
                      onChanged: (value) => setState(() => _isActive = value),
                      contentPadding: EdgeInsets.zero,
                      title: const Text(
                        'Active employee',
                        style: TextStyle(fontWeight: FontWeight.w600),
                      ),
                      subtitle: const Text(
                        'Include this person in the active team.',
                        style: TextStyle(fontSize: 12),
                      ),
                    ),
                    SwitchListTile(
                      key: const ValueKey('employee-remote'),
                      value: _isRemote,
                      onChanged: (value) => setState(() => _isRemote = value),
                      contentPadding: EdgeInsets.zero,
                      title: const Text(
                        'Works remotely',
                        style: TextStyle(fontWeight: FontWeight.w600),
                      ),
                      subtitle: const Text(
                        'This person works outside the office.',
                        style: TextStyle(fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: () => Navigator.of(context).pop(),
                    child: const Text('Cancel'),
                  ),
                  const SizedBox(width: 9),
                  FilledButton.icon(
                    key: const ValueKey('save-employee'),
                    onPressed: _save,
                    icon: Icon(_editing ? Icons.check : Icons.person_add_alt_1),
                    label: Text(_editing ? 'Save changes' : 'Add employee'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _formField({required String label, required Widget child}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [_FieldLabel(label), const SizedBox(height: 7), child],
    );
  }
}

class EmployeeDetailsScreen extends StatefulWidget {
  const EmployeeDetailsScreen({
    required this.employee,
    required this.onUpdated,
    required this.onDeleted,
    super.key,
  });

  final Employee employee;
  final ValueChanged<Employee> onUpdated;
  final ValueChanged<String> onDeleted;

  @override
  State<EmployeeDetailsScreen> createState() => _EmployeeDetailsScreenState();
}

class _EmployeeDetailsScreenState extends State<EmployeeDetailsScreen> {
  late Employee _employee = widget.employee;

  Future<void> _edit() async {
    final updated = await Navigator.of(context).push<Employee>(
      MaterialPageRoute(
        builder: (_) => EmployeeFormScreen(employee: _employee),
      ),
    );
    if (updated == null || !mounted) return;
    setState(() => _employee = updated);
    widget.onUpdated(updated);
  }

  Future<void> _delete() async {
    final confirmed = await _confirmDelete(context, _employee.name);
    if (!confirmed || !mounted) return;
    widget.onDeleted(_employee.id);
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final employee = _employee;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: _canvas,
        title: const Text('Employee details'),
        actions: [
          IconButton(
            tooltip: 'More actions',
            onPressed: _delete,
            icon: const Icon(Icons.more_horiz),
          ),
        ],
      ),
      body: _PageScroll(
        maxWidth: 800,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _FormCard(
              child: Column(
                children: [
                  _Avatar(employee: employee, size: 76),
                  const SizedBox(height: 13),
                  Text(
                    employee.name,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 23,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    employee.role,
                    style: const TextStyle(color: _muted, fontSize: 14),
                  ),
                  const SizedBox(height: 12),
                  _StatusChip(active: employee.isActive),
                  const SizedBox(height: 20),
                  const Divider(),
                  const SizedBox(height: 5),
                  _DetailLine(
                    icon: Icons.apartment_outlined,
                    label: 'Department',
                    value: employee.department,
                  ),
                  _DetailLine(
                    icon: Icons.mail_outline,
                    label: 'Work email',
                    value: employee.email,
                  ),
                  _DetailLine(
                    icon: Icons.phone_outlined,
                    label: 'Phone',
                    value: employee.phone,
                  ),
                  _DetailLine(
                    icon: Icons.badge_outlined,
                    label: 'Employment',
                    value: employee.employmentType,
                  ),
                  _DetailLine(
                    icon: Icons.calendar_month_outlined,
                    label: 'First day',
                    value: _formatDate(employee.joinDate),
                  ),
                  _DetailLine(
                    icon: Icons.schedule_outlined,
                    label: 'Usual start',
                    value: employee.shiftStart.format(context),
                  ),
                  _DetailLine(
                    icon: Icons.home_work_outlined,
                    label: 'Workplace',
                    value: employee.isRemote ? 'Remote' : 'In office',
                  ),
                  if (employee.skills.isNotEmpty) ...[
                    const Divider(height: 24),
                    const Align(
                      alignment: Alignment.centerLeft,
                      child: _FieldLabel('Skills'),
                    ),
                    const SizedBox(height: 10),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: employee.skills
                            .map((skill) => _SkillChip(skill: skill))
                            .toList(),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 17),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _delete,
                    icon: const Icon(Icons.person_remove_outlined),
                    label: const Text('Remove'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: _edit,
                    icon: const Icon(Icons.edit_outlined),
                    label: const Text('Edit employee'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({
    required this.userEmail,
    required this.onSignOut,
    super.key,
  });

  final String userEmail;
  final VoidCallback onSignOut;

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _emailUpdates = true;
  bool _weeklySummary = false;
  String _defaultScreen = 'Dashboard';
  String _dateFormat = 'MMM d, yyyy';

  @override
  Widget build(BuildContext context) {
    return _PageScroll(
      maxWidth: 800,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _SectionHeading(
            title: 'Preferences',
            subtitle: 'Make Peopleboard work the way you like.',
          ),
          const SizedBox(height: 18),
          _FormCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const _FieldLabel('Notifications'),
                SwitchListTile(
                  value: _emailUpdates,
                  onChanged: (value) => setState(() => _emailUpdates = value),
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Email updates'),
                  subtitle: const Text('Get notified about important changes.'),
                ),
                SwitchListTile(
                  value: _weeklySummary,
                  onChanged: (value) => setState(() => _weeklySummary = value),
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Weekly team summary'),
                  subtitle: const Text('A short recap delivered every Monday.'),
                ),
                const Divider(height: 28),
                const _FieldLabel('Default landing page'),
                RadioGroup<String>(
                  groupValue: _defaultScreen,
                  onChanged: (value) {
                    if (value != null) setState(() => _defaultScreen = value);
                  },
                  child: const Column(
                    children: [
                      RadioListTile<String>(
                        value: 'Dashboard',
                        title: Text('Dashboard'),
                        contentPadding: EdgeInsets.zero,
                      ),
                      RadioListTile<String>(
                        value: 'Employees',
                        title: Text('Employees'),
                        contentPadding: EdgeInsets.zero,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                const _FieldLabel('Date format'),
                const SizedBox(height: 7),
                DropdownButtonFormField<String>(
                  initialValue: _dateFormat,
                  decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.calendar_today_outlined),
                  ),
                  items: const [
                    DropdownMenuItem(
                      value: 'MMM d, yyyy',
                      child: Text('Dec 24, 2026'),
                    ),
                    DropdownMenuItem(
                      value: 'dd/MM/yyyy',
                      child: Text('24/12/2026'),
                    ),
                    DropdownMenuItem(
                      value: 'MM/dd/yyyy',
                      child: Text('12/24/2026'),
                    ),
                  ],
                  onChanged: (value) {
                    if (value != null) setState(() => _dateFormat = value);
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          _FormCard(
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Your account',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                      SizedBox(height: 5),
                      Text(
                        'Signed in with ${widget.userEmail}',
                        style: TextStyle(color: _muted, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                TextButton.icon(
                  onPressed: () async {
                    final confirmed = await showDialog<bool>(
                      context: context,
                      builder: (context) => AlertDialog(
                        title: const Text('Sign out?'),
                        content: const Text(
                          'You can sign back in any time with your account.',
                        ),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(context, false),
                            child: const Text('Stay signed in'),
                          ),
                          FilledButton(
                            onPressed: () => Navigator.pop(context, true),
                            child: const Text('Sign out'),
                          ),
                        ],
                      ),
                    );
                    if (confirmed == true && context.mounted) {
                      widget.onSignOut();
                    }
                  },
                  icon: const Icon(Icons.logout_rounded, size: 18),
                  label: const Text('Sign out'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Align(
            alignment: Alignment.centerRight,
            child: FilledButton.icon(
              onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Your preferences are saved.')),
              ),
              icon: const Icon(Icons.check, size: 18),
              label: const Text('Save preferences'),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmployeeRow extends StatelessWidget {
  const _EmployeeRow({
    required this.employee,
    required this.onTap,
    this.onMore,
    this.showDepartment = false,
  });

  final Employee employee;
  final VoidCallback onTap;
  final VoidCallback? onMore;
  final bool showDepartment;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(15),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(15),
        child: Container(
          padding: const EdgeInsets.fromLTRB(13, 12, 8, 12),
          decoration: BoxDecoration(
            border: Border.all(color: _line),
            borderRadius: BorderRadius.circular(15),
          ),
          child: Row(
            children: [
              _Avatar(employee: employee, size: 42),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      employee.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      showDepartment
                          ? '${employee.role} · ${employee.department}'
                          : employee.role,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: _muted, fontSize: 11),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              if (showDepartment && MediaQuery.sizeOf(context).width > 540)
                _StatusChip(active: employee.isActive),
              if (onMore != null)
                IconButton(
                  tooltip: 'Actions for ${employee.name}',
                  onPressed: onMore,
                  icon: const Icon(Icons.more_vert),
                )
              else
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 8),
                  child: Icon(
                    Icons.chevron_right_rounded,
                    color: _muted,
                    size: 20,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Avatar extends StatelessWidget {
  const _Avatar({required this.employee, required this.size});

  final Employee employee;
  final double size;

  @override
  Widget build(BuildContext context) {
    final colors = [
      const Color(0xFFE4ECFF),
      const Color(0xFFFFEDE3),
      const Color(0xFFE3F4EC),
      const Color(0xFFF5E8FB),
      const Color(0xFFFFF3D9),
    ];
    final color =
        colors[employee.name.codeUnits.fold<int>(0, (a, b) => a + b) %
            colors.length];
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: color,
      child: Text(
        _initials(employee.name),
        style: TextStyle(
          color: _ink,
          fontSize: size * .29,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.active});

  final bool active;

  @override
  Widget build(BuildContext context) {
    final color = active ? const Color(0xFF14845F) : _muted;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: active ? const Color(0xFFE6F6EF) : const Color(0xFFF0F1F4),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        active ? 'Active' : 'Inactive',
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _DetailLine extends StatelessWidget {
  const _DetailLine({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: _muted),
          const SizedBox(width: 11),
          SizedBox(
            width: 112,
            child: Text(
              label,
              style: const TextStyle(color: _muted, fontSize: 12),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}

class _SkillChip extends StatelessWidget {
  const _SkillChip({required this.skill});

  final String skill;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
      decoration: BoxDecoration(
        color: const Color(0xFFEEF2FF),
        borderRadius: BorderRadius.circular(18),
      ),
      child: Text(
        skill,
        style: const TextStyle(
          color: _blue,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class _PickerButton extends StatelessWidget {
  const _PickerButton({
    required this.icon,
    required this.label,
    required this.onTap,
    super.key,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return OutlinedButton.icon(
      onPressed: onTap,
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(50),
        alignment: Alignment.centerLeft,
        foregroundColor: _ink,
        side: const BorderSide(color: _line),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      icon: Icon(icon, size: 19, color: _blue),
      label: Text(label),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  const _FieldLabel(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Text(
      label,
      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 4),
        Text(subtitle, style: const TextStyle(color: _muted, fontSize: 12)),
      ],
    );
  }
}

class _FormCard extends StatelessWidget {
  const _FormCard({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _line),
      ),
      child: Material(color: Colors.white, child: child),
    );
  }
}

class _PageScroll extends StatelessWidget {
  const _PageScroll({required this.child, this.maxWidth = 1200});

  final Widget child;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: maxWidth),
          child: child,
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.icon,
    required this.title,
    required this.message,
  });

  final IconData icon;
  final String title;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _line),
      ),
      child: Column(
        children: [
          Icon(icon, size: 35, color: _blue),
          const SizedBox(height: 11),
          Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 5),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(color: _muted, fontSize: 12),
          ),
        ],
      ),
    );
  }
}

Future<bool> _confirmDelete(BuildContext context, String name) async {
  return await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          icon: const Icon(Icons.person_remove_outlined),
          title: const Text('Remove this employee?'),
          content: Text(
            '$name will be removed from your team. You can add them again later.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Keep employee'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFFC44C55),
              ),
              child: const Text('Remove'),
            ),
          ],
        ),
      ) ??
      false;
}

String _initials(String value) {
  final parts = value
      .trim()
      .split(RegExp(r'[\s._-]+'))
      .where((part) => part.isNotEmpty)
      .toList();
  if (parts.isEmpty) return '?';
  return parts.take(2).map((part) => part[0].toUpperCase()).join();
}

String _formatDate(DateTime date) =>
    '${_monthNames[date.month - 1]} ${date.day}, ${date.year}';

const _monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

List<Employee> _sampleEmployees() {
  final now = DateTime.now();
  return [
    Employee(
      id: 'EMP-1001',
      name: 'Taylor Morgan',
      email: 'taylor.morgan@northstar.com',
      phone: '+1 (415) 555-0182',
      department: 'Engineering',
      role: 'Software Engineer',
      employmentType: 'Full-time',
      joinDate: DateTime(now.year - 1, 3, 14),
      shiftStart: const TimeOfDay(hour: 9, minute: 0),
      skills: const ['Problem solving', 'Data analysis'],
      isActive: true,
      isRemote: true,
    ),
    Employee(
      id: 'EMP-1002',
      name: 'Jordan Lee',
      email: 'jordan.lee@northstar.com',
      phone: '+1 (415) 555-0144',
      department: 'Design',
      role: 'Product Designer',
      employmentType: 'Full-time',
      joinDate: DateTime(now.year - 1, 7, 8),
      shiftStart: const TimeOfDay(hour: 9, minute: 30),
      skills: const ['Communication', 'Project planning'],
      isActive: true,
      isRemote: false,
    ),
    Employee(
      id: 'EMP-1003',
      name: 'Casey Patel',
      email: 'casey.patel@northstar.com',
      phone: '+1 (415) 555-0109',
      department: 'Product',
      role: 'Product Manager',
      employmentType: 'Full-time',
      joinDate: DateTime(now.year, 1, 12),
      shiftStart: const TimeOfDay(hour: 8, minute: 30),
      skills: const ['Leadership', 'Project planning'],
      isActive: true,
      isRemote: true,
    ),
    Employee(
      id: 'EMP-1004',
      name: 'Sam Rivera',
      email: 'sam.rivera@northstar.com',
      phone: '+1 (415) 555-0173',
      department: 'Marketing',
      role: 'Marketing Specialist',
      employmentType: 'Part-time',
      joinDate: DateTime(now.year, 4, 2),
      shiftStart: const TimeOfDay(hour: 10, minute: 0),
      skills: const ['Communication', 'Customer care'],
      isActive: true,
      isRemote: false,
    ),
    Employee(
      id: 'EMP-1005',
      name: 'Riley Chen',
      email: 'riley.chen@northstar.com',
      phone: '+1 (415) 555-0126',
      department: 'People',
      role: 'People Partner',
      employmentType: 'Full-time',
      joinDate: DateTime(now.year - 2, 10, 21),
      shiftStart: const TimeOfDay(hour: 9, minute: 0),
      skills: const ['Leadership', 'Communication'],
      isActive: false,
      isRemote: true,
    ),
  ];
}
