import 'package:flutter/material.dart';

import '../services/api_client.dart';

class ToolkitScreen extends StatefulWidget {
  const ToolkitScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<ToolkitScreen> createState() => _ToolkitScreenState();
}

class _ToolkitScreenState extends State<ToolkitScreen> {
  final _taskCtrl = TextEditingController();
  List<dynamic> _tasks = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _taskCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final res = await widget.client.get('/toolkit/tasks');
      if (mounted) {
        setState(() => _tasks = (res['tasks'] as List<dynamic>? ?? const []));
      }
    } on ApiException {
      // Ignore load error when unauthenticated
    }
  }

  Future<void> _add() async {
    final title = _taskCtrl.text.trim();
    if (title.isEmpty) return;
    await widget.client.post('/toolkit/tasks', body: {'title': title});
    _taskCtrl.clear();
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Toolkit Tasks')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _taskCtrl,
            decoration: const InputDecoration(labelText: 'New Task'),
          ),
          const SizedBox(height: 8),
          FilledButton(onPressed: _add, child: const Text('Add Task')),
          const Divider(height: 24),
          ..._tasks.map((raw) {
            final t = raw as Map<String, dynamic>;
            return CheckboxListTile(
              title: Text(t['title']?.toString() ?? ''),
              value: t['done'] == true,
              onChanged: (v) async {
                await widget.client.patch(
                  '/toolkit/tasks/${t['id']}',
                  body: {'done': v ?? false},
                );
                await _load();
              },
            );
          }),
        ],
      ),
    );
  }
}
