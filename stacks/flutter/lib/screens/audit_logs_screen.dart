import 'package:flutter/material.dart';

import '../services/api_client.dart';

class AuditLogsScreen extends StatefulWidget {
  const AuditLogsScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<AuditLogsScreen> createState() => _AuditLogsScreenState();
}

class _AuditLogsScreenState extends State<AuditLogsScreen> {
  List<dynamic> _logs = const [];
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
      final res = await widget.client.get('/audit-logs');
      if (!mounted) return;
      setState(() => _logs = (res['logs'] as List<dynamic>? ?? const []));
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Audit Logs')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : ListView.builder(
                  itemCount: _logs.length,
                  itemBuilder: (context, index) {
                    final item = _logs[index] as Map<String, dynamic>;
                    return ListTile(
                      title: Text(item['action']?.toString() ?? ''),
                      subtitle: Text(
                        '${item['summary']} · ${item['actorName']} (${item['actorRole']})',
                      ),
                    );
                  },
                ),
    );
  }
}
