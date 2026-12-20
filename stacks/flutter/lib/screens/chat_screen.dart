import 'package:flutter/material.dart';

import '../services/api_client.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _msgCtrl = TextEditingController();
  List<dynamic> _messages = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _msgCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final res = await widget.client.get('/chat/messages');
      if (mounted) {
        setState(
          () => _messages = (res['messages'] as List<dynamic>? ?? const []),
        );
      }
    } on ApiException {
      // Ignore load error when unauthenticated
    }
  }

  Future<void> _send() async {
    final content = _msgCtrl.text.trim();
    if (content.isEmpty) return;
    await widget.client.post('/chat/messages', body: {'content': content});
    _msgCtrl.clear();
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('AI Chat')),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final m = _messages[index] as Map<String, dynamic>;
                return ListTile(
                  title: Text(m['role']?.toString() ?? ''),
                  subtitle: Text(m['content']?.toString() ?? ''),
                );
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _msgCtrl,
                    decoration: const InputDecoration(hintText: 'Ask assistant'),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(onPressed: _send, child: const Text('Send')),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
