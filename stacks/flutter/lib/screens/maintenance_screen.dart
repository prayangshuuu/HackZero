import 'package:flutter/material.dart';

import '../services/api_client.dart';

class MaintenanceScreen extends StatefulWidget {
  const MaintenanceScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<MaintenanceScreen> createState() => _MaintenanceScreenState();
}

class _MaintenanceScreenState extends State<MaintenanceScreen> {
  bool _enabled = false;
  String? _status;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final data = await widget.client.get('/maintenance');
      if (mounted) {
        setState(() {
          _enabled = data['enabled'] == true;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _status = '$e';
        });
      }
    }
  }

  Future<void> _toggle(bool value) async {
    try {
      final data = await widget.client.patch('/maintenance', body: {'enabled': value});
      if (mounted) {
        setState(() {
          _enabled = data['enabled'] == true;
          _status = _enabled ? 'Maintenance enabled.' : 'Maintenance disabled.';
        });
      }
    } catch (e) {
      if (mounted) setState(() => _status = '$e');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Maintenance Mode')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SwitchListTile(
                  title: const Text('Enable maintenance mode'),
                  value: _enabled,
                  onChanged: _toggle,
                ),
                if (_status != null) Text(_status!),
              ],
            ),
    );
  }
}
