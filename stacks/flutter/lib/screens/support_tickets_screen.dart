import 'package:flutter/material.dart';

import '../services/api_client.dart';

class SupportTicketsScreen extends StatefulWidget {
  const SupportTicketsScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<SupportTicketsScreen> createState() => _SupportTicketsScreenState();
}

class _SupportTicketsScreenState extends State<SupportTicketsScreen> {
  final _subjectCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  List<dynamic> _tickets = const [];
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _subjectCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await widget.client.get('/support-tickets');
      if (!mounted) return;
      setState(() => _tickets = (res['tickets'] as List<dynamic>? ?? const []));
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _create() async {
    final subject = _subjectCtrl.text.trim();
    final desc = _descCtrl.text.trim();
    if (subject.isEmpty || desc.isEmpty) return;
    try {
      await widget.client.post('/support-tickets', body: {
        'subject': subject,
        'description': desc,
        'priority': 'medium',
      });
      _subjectCtrl.clear();
      _descCtrl.clear();
      await _load();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Support Tickets')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_error!),
            ),
          TextField(
            controller: _subjectCtrl,
            decoration: const InputDecoration(labelText: 'Subject'),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _descCtrl,
            decoration: const InputDecoration(labelText: 'Description'),
          ),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: _create,
            child: const Text('Create Ticket'),
          ),
          const Divider(height: 32),
          if (_loading)
            const Center(child: CircularProgressIndicator())
          else
            ..._tickets.map((raw) {
              final t = raw as Map<String, dynamic>;
              return ListTile(
                title: Text(t['subject']?.toString() ?? ''),
                subtitle: Text(
                  '${t['status']} · ${t['priority']} · Assigned: ${t['assignedToName'] ?? 'Unassigned'}',
                ),
              );
            }),
        ],
      ),
    );
  }
}
