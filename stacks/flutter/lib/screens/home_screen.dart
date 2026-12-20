import 'package:flutter/material.dart';

import '../config/api_config.dart';
import '../services/api_client.dart';
import '../services/health_service.dart';
// Optional feature imports. HackZero tooling adds and removes these entries.
import '../services/auth_service.dart';
import 'sign_in_screen.dart';
import 'dashboards_screen.dart';
import 'system_settings_screen.dart';
import 'audit_logs_screen.dart';
import 'support_tickets_screen.dart';
import 'workspace_screen.dart';
import 'toolkit_screen.dart';
import 'ai_screen.dart';
import 'billing_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _healthStatus = 'Checking...';
  String _sessionLabel = 'Not signed in';

  @override
  void initState() {
    super.initState();
    _checkHealth();
  }

  Future<void> _checkHealth() async {
    try {
      final ok = await HealthService(widget.client).checkHealth();
      if (mounted) {
        setState(() => _healthStatus = ok ? 'API healthy' : 'API unavailable');
      }
    } catch (_) {
      if (mounted) setState(() => _healthStatus = 'Offline');
    }
  }

  @override
  Widget build(BuildContext context) {
    final destinations = <(String, WidgetBuilder)>[
      // Optional feature routes. HackZero tooling adds and removes these entries.
      ('Role Dashboards', (_) => DashboardsScreen(client: widget.client)),
      ('System Settings', (_) => SystemSettingsScreen(client: widget.client)),
      ('Audit Logs', (_) => AuditLogsScreen(client: widget.client)),
      ('Support Tickets', (_) => SupportTicketsScreen(client: widget.client)),
      ('Workspace', (_) => WorkspaceScreen(client: widget.client)),
      ('Toolkit', (_) => ToolkitScreen(client: widget.client)),
      ('AI RAG', (_) => AiScreen(client: widget.client)),
      ('Billing', (_) => BillingScreen(client: widget.client)),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('HackZero Flutter')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('YOUR WORKSPACE',
                      style: Theme.of(context).textTheme.labelLarge),
                  const SizedBox(height: 4),
                  Text('Welcome back',
                      style: Theme.of(context).textTheme.headlineMedium),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          '${ApiConfig.backendStack} · $_healthStatus',
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.refresh),
                        onPressed: _checkHealth,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          // Optional auth card. HackZero tooling adds and removes this block.
          Card(
            child: ListTile(
              title: Text(_sessionLabel),
              trailing: FilledButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => SignInScreen(
                        client: widget.client,
                        onSignedIn: (ApiUser user) {
                          setState(
                            () => _sessionLabel = '${user.name} (${user.role})',
                          );
                        },
                      ),
                    ),
                  );
                },
                child: const Text('Sign In'),
              ),
            ),
          ),
          const SizedBox(height: 12),
          ...destinations.map(
            (entry) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: OutlinedButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(builder: entry.$2),
                  );
                },
                child: Text(entry.$1),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
