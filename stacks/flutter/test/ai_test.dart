import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/ai_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('AiScreen configures provider, indexes docs, and queries RAG',
      (tester) async {
    final docs = <String>[];
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/ai/config' && method == 'GET') {
          return ApiHttpResponse(
            200,
            '{"config":{"apiUrl":"","model":"local-rag","hasApiKey":false,"mode":"local"}}',
          );
        }
        if (uri.path == '/api/v1/ai/config' && method == 'PUT') {
          return ApiHttpResponse(
            200,
            '{"config":{"apiUrl":"http://localhost:11434/v1","model":"llama3.1","hasApiKey":false,"mode":"local"}}',
          );
        }
        if (uri.path == '/api/v1/ai/documents' && method == 'GET') {
          return ApiHttpResponse(200, '{"documents":[${docs.join(',')}]}');
        }
        if (uri.path == '/api/v1/ai/documents' && method == 'POST') {
          const d =
              '{"id":"1","title":"IELTS Rubric","source":"manual","excerpt":"Band 8 essay guide"}';
          docs.add(d);
          return ApiHttpResponse(201, '{"document":$d}');
        }
        if (uri.path == '/api/v1/ai/query' && method == 'POST') {
          return ApiHttpResponse(
            200,
            '{"answer":"Grounded answer from IELTS Rubric","mode":"local","model":"local-rag","sources":[{"id":"1","title":"IELTS Rubric","source":"manual","score":2,"excerpt":"Band 8 essay guide"}]}',
          );
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(MaterialApp(home: AiScreen(client: client)));
    await tester.pumpAndSettle();

    await tester.enterText(
        find.widgetWithText(TextField, 'Document Title'), 'IELTS Rubric');
    await tester.enterText(
        find.widgetWithText(TextField, 'Document Content'), 'Band 8 essay guide');
    await tester.tap(find.text('Index Document'));
    await tester.pumpAndSettle();

    expect(find.text('IELTS Rubric'), findsOneWidget);

    await tester.ensureVisible(find.widgetWithText(TextField, 'Query'));
    await tester.enterText(
        find.widgetWithText(TextField, 'Query'), 'How to score Band 8?');
    await tester.ensureVisible(find.text('Pull & Get Response'));
    await tester.tap(find.text('Pull & Get Response'));
    await tester.pumpAndSettle();

    expect(find.text('Grounded answer from IELTS Rubric'), findsOneWidget);
    expect(find.text('Source: IELTS Rubric'), findsOneWidget);
  });
}
