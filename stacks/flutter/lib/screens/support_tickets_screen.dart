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
  bool _saving = false;
  String? _editing;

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

  void _clearForm() {
    _subjectCtrl.clear();
    _descCtrl.clear();
    setState(() => _editing = null);
  }

  Future<void> _save() async {
    final subject = _subjectCtrl.text.trim();
    final desc = _descCtrl.text.trim();
    if (subject.isEmpty || desc.isEmpty) return;
    setState(() => _saving = true);
    try {
      final id = _editing;
      final payload = {'subject': subject, 'description': desc};
      if (id == null) {
        await widget.client.post('/support-tickets', body: payload);
      } else {
        await widget.client.patch('/support-tickets/${Uri.encodeComponent(id)}',
            body: payload);
      }
      if (!mounted) return;
      _clearForm();
      await _load();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _delete(String id) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete this ticket?'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancel')),
          FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Delete')),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await widget.client.delete('/support-tickets/${Uri.encodeComponent(id)}');
      if (!mounted) return;
      if (_editing == id) _clearForm();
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
            maxLength: 160,
            decoration: const InputDecoration(labelText: 'Subject'),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _descCtrl,
            maxLength: 4000,
            decoration: const InputDecoration(labelText: 'Description'),
          ),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: _saving ? null : _save,
            child: Text(_editing == null ? 'Create Ticket' : 'Save Ticket'),
          ),
          if (_editing != null)
            TextButton(
                onPressed: _saving ? null : _clearForm,
                child: const Text('Cancel edit')),
          const Divider(height: 32),
          if (_loading)
            const Center(child: CircularProgressIndicator())
          else
            ..._tickets.map((raw) {
              final t = raw as Map<String, dynamic>;
              final id = t['id']?.toString();
              return ListTile(
                title: Text(t['subject']?.toString() ?? ''),
                trailing: id == null
                    ? null
                    : PopupMenuButton<String>(
                        onSelected: (action) {
                          if (action == 'delete') {
                            _delete(id);
                          } else {
                            _subjectCtrl.text = t['subject']?.toString() ?? '';
                            _descCtrl.text = t['description']?.toString() ?? '';
                            setState(() => _editing = id);
                          }
                        },
                        itemBuilder: (_) => const [
                          PopupMenuItem(
                              value: 'edit', child: Text('Edit ticket')),
                          PopupMenuItem(
                              value: 'delete', child: Text('Delete ticket')),
                        ],
                      ),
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
