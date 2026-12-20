import 'package:flutter/material.dart';

import '../services/api_client.dart';

class SystemSettingsScreen extends StatefulWidget {
  const SystemSettingsScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<SystemSettingsScreen> createState() => _SystemSettingsScreenState();
}

class _SystemSettingsScreenState extends State<SystemSettingsScreen> {
  final _appNameCtrl = TextEditingController();
  final _taglineCtrl = TextEditingController();
  bool _maintenanceMode = false;
  bool _webhooksEnabled = false;
  bool _loading = true;
  String? _status;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _appNameCtrl.dispose();
    _taglineCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await widget.client.get('/settings');
      final s = res['settings'] as Map<String, dynamic>;
      _appNameCtrl.text = s['appName']?.toString() ?? '';
      _taglineCtrl.text = s['tagline']?.toString() ?? '';
      _maintenanceMode = s['maintenanceMode'] == true;
      _webhooksEnabled = s['integrations']?['webhooksEnabled'] == true;
    } on ApiException catch (e) {
      _status = e.message;
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _save() async {
    setState(() => _status = null);
    try {
      await widget.client.patch('/settings', body: {
        'appName': _appNameCtrl.text.trim(),
        'tagline': _taglineCtrl.text.trim(),
        'maintenanceMode': _maintenanceMode,
        'integrations': {'webhooksEnabled': _webhooksEnabled},
      });
      if (mounted) setState(() => _status = 'Settings saved.');
    } on ApiException catch (e) {
      if (mounted) setState(() => _status = e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('System Settings')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_status != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Text(_status!),
                  ),
                TextField(
                  controller: _appNameCtrl,
                  decoration: const InputDecoration(labelText: 'App Name'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _taglineCtrl,
                  decoration: const InputDecoration(labelText: 'Tagline'),
                ),
                SwitchListTile(
                  title: const Text('Maintenance Mode'),
                  value: _maintenanceMode,
                  onChanged: (v) => setState(() => _maintenanceMode = v),
                ),
                SwitchListTile(
                  title: const Text('Webhooks Enabled'),
                  value: _webhooksEnabled,
                  onChanged: (v) => setState(() => _webhooksEnabled = v),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: _save,
                  child: const Text('Save Settings (Admin)'),
                ),
              ],
            ),
    );
  }
}
