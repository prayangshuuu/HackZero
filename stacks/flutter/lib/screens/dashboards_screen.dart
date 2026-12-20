import 'package:flutter/material.dart';

import '../services/api_client.dart';

class DashboardsScreen extends StatefulWidget {
  const DashboardsScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<DashboardsScreen> createState() => _DashboardsScreenState();
}

class _DashboardsScreenState extends State<DashboardsScreen> {
  Map<String, dynamic>? _userDash;
  Map<String, dynamic>? _adminDash;
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final userDash = await widget.client.get('/dashboards/user');
      Map<String, dynamic>? adminDash;
      if (userDash['role'] == 'admin') {
        adminDash = await widget.client.get('/dashboards/admin');
      }
      if (!mounted) return;
      setState(() {
        _userDash = userDash;
        _adminDash = adminDash;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Role-Based Dashboards')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'User Dashboard',
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                            const SizedBox(height: 8),
                            Text('Role: ${_userDash?['role']}'),
                            Text(
                              'Projects: ${_userDash?['summary']?['projects'] ?? 0}',
                            ),
                            Text(
                              'Tasks: ${_userDash?['summary']?['tasks'] ?? 0}',
                            ),
                            Text(
                              'Open tickets: ${_userDash?['summary']?['openTickets'] ?? 0}',
                            ),
                          ],
                        ),
                      ),
                    ),
                    if (_adminDash != null) ...[
                      const SizedBox(height: 16),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Admin Dashboard',
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              const SizedBox(height: 8),
                              Text(
                                'Open queue: ${_adminDash?['summary']?['openTickets'] ?? 0}',
                              ),
                              Text(
                                'Audit events: ${_adminDash?['summary']?['auditEvents'] ?? 0}',
                              ),
                              Text(
                                'Maintenance mode: ${_adminDash?['summary']?['maintenanceMode'] ?? false}',
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
    );
  }
}
