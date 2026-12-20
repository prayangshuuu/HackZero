import 'package:flutter/material.dart';

import '../services/api_client.dart';

class WorkspaceScreen extends StatefulWidget {
  const WorkspaceScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<WorkspaceScreen> createState() => _WorkspaceScreenState();
}

class _WorkspaceScreenState extends State<WorkspaceScreen> {
  final _titleCtrl = TextEditingController();
  List<dynamic> _projects = const [];
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final res = await widget.client.get('/workspace/projects');
      if (mounted) {
        setState(
          () => _projects = (res['projects'] as List<dynamic>? ?? const []),
        );
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  Future<void> _add() async {
    final title = _titleCtrl.text.trim();
    if (title.isEmpty) return;
    try {
      await widget.client.post('/workspace/projects', body: {'title': title});
      _titleCtrl.clear();
      await _load();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Workspace')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_error != null) Text(_error!),
          TextField(
            controller: _titleCtrl,
            decoration: const InputDecoration(labelText: 'New Project Title'),
          ),
          const SizedBox(height: 8),
          FilledButton(onPressed: _add, child: const Text('Add Project')),
          const Divider(height: 24),
          ..._projects.map((raw) {
            final p = raw as Map<String, dynamic>;
            return ListTile(title: Text(p['title']?.toString() ?? ''));
          }),
        ],
      ),
    );
  }
}
