import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/chat_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('ChatScreen sends and displays messages', (tester) async {
    final messages = <String>[];
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/chat/messages' && method == 'GET') {
          return ApiHttpResponse(200, '{"messages":[${messages.join(',')}]}');
        }
        if (uri.path == '/api/v1/chat/messages' && method == 'POST') {
          const m =
              '{"id":"1","role":"user","content":"Hello","createdAt":"2026-01-01T00:00:00Z"}';
          const r =
              '{"id":"2","role":"assistant","content":"Hi there","createdAt":"2026-01-01T00:00:01Z"}';
          messages.addAll([m, r]);
          return ApiHttpResponse(201, '{"message":$m,"reply":$r}');
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(MaterialApp(home: ChatScreen(client: client)));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'Hello');
    await tester.tap(find.text('Send'));
    await tester.pumpAndSettle();

    expect(find.text('Hello'), findsOneWidget);
    expect(find.text('Hi there'), findsOneWidget);
  });
}
