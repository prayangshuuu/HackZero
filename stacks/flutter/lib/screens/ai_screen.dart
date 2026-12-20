import 'package:flutter/material.dart';

import '../services/api_client.dart';

class AiScreen extends StatefulWidget {
  const AiScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<AiScreen> createState() => _AiScreenState();
}

class _AiScreenState extends State<AiScreen> {
  final _urlCtrl = TextEditingController();
  final _keyCtrl = TextEditingController();
  final _modelCtrl = TextEditingController(text: 'local-rag');
  final _titleCtrl = TextEditingController();
  final _contentCtrl = TextEditingController();
  final _queryCtrl = TextEditingController();

  String _mode = 'local';
  List<dynamic> _documents = const [];
  String? _answer;
  List<dynamic> _sources = const [];
  String? _status;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _urlCtrl.dispose();
    _keyCtrl.dispose();
    _modelCtrl.dispose();
    _titleCtrl.dispose();
    _contentCtrl.dispose();
    _queryCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final cfgRes = await widget.client.get('/ai/config');
      final docsRes = await widget.client.get('/ai/documents');
      final cfg = cfgRes['config'] as Map<String, dynamic>? ?? const {};
      if (mounted) {
        setState(() {
          _urlCtrl.text = cfg['apiUrl']?.toString() ?? '';
          _modelCtrl.text = cfg['model']?.toString() ?? 'local-rag';
          _mode = cfg['mode']?.toString() ?? 'local';
          _documents = docsRes['documents'] as List<dynamic>? ?? const [];
        });
      }
    } on ApiException {
      // Ignore load error when unauthenticated
    }
  }

  Future<void> _saveConfig() async {
    final res = await widget.client.request(
      'PUT',
      '/ai/config',
      jsonBody: {
        'apiUrl': _urlCtrl.text.trim(),
        if (_keyCtrl.text.trim().isNotEmpty) 'apiKey': _keyCtrl.text.trim(),
        'model': _modelCtrl.text.trim(),
      },
    );
    final cfg = res['config'] as Map<String, dynamic>? ?? const {};
    _keyCtrl.clear();
    if (mounted) {
      setState(() {
        _mode = cfg['mode']?.toString() ?? _mode;
        _status = 'Saved AI config ($_mode mode)';
      });
    }
  }

  Future<void> _indexDocument() async {
    final title = _titleCtrl.text.trim();
    final content = _contentCtrl.text.trim();
    if (title.isEmpty || content.isEmpty) return;
    await widget.client.post(
      '/ai/documents',
      body: {'title': title, 'content': content},
    );
    _titleCtrl.clear();
    _contentCtrl.clear();
    await _load();
  }

  Future<void> _runQuery() async {
    final query = _queryCtrl.text.trim();
    if (query.isEmpty) return;
    final res = await widget.client.post('/ai/query', body: {'query': query});
    if (mounted) {
      setState(() {
        _answer = res['answer']?.toString();
        _sources = res['sources'] as List<dynamic>? ?? const [];
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('AI RAG & Provider')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
          if (_status != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_status!),
            ),
          Text('Provider Config ($_mode mode)',
              style: Theme.of(context).textTheme.titleMedium),
          TextField(
            controller: _urlCtrl,
            decoration: const InputDecoration(labelText: 'Provider API URL'),
          ),
          TextField(
            controller: _keyCtrl,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'API Key'),
          ),
          TextField(
            controller: _modelCtrl,
            decoration: const InputDecoration(labelText: 'Model'),
          ),
          const SizedBox(height: 8),
          FilledButton(onPressed: _saveConfig, child: const Text('Save Config')),
          const Divider(height: 28),
          Text('Knowledge Index (${_documents.length})',
              style: Theme.of(context).textTheme.titleMedium),
          TextField(
            controller: _titleCtrl,
            decoration: const InputDecoration(labelText: 'Document Title'),
          ),
          TextField(
            controller: _contentCtrl,
            decoration: const InputDecoration(labelText: 'Document Content'),
          ),
          const SizedBox(height: 8),
          FilledButton(
              onPressed: _indexDocument, child: const Text('Index Document')),
          for (final doc in _documents)
            ListTile(
              title: Text((doc as Map<String, dynamic>)['title']?.toString() ?? ''),
              subtitle: Text(doc['excerpt']?.toString() ?? ''),
            ),
          const Divider(height: 28),
          Text('RAG Query & Response',
              style: Theme.of(context).textTheme.titleMedium),
          TextField(
            controller: _queryCtrl,
            decoration: const InputDecoration(labelText: 'Query'),
          ),
          const SizedBox(height: 8),
          FilledButton(
              onPressed: _runQuery, child: const Text('Pull & Get Response')),
          if (_answer != null) ...[
            const SizedBox(height: 12),
            Text(_answer!),
            for (final src in _sources)
              Text(
                'Source: ${(src as Map<String, dynamic>)['title']}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ],
        ),
      ),
    );
  }
}
