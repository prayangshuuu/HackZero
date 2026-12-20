import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/toolkit_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('ToolkitScreen lists and adds tasks', (tester) async {
    final tasks = <String>[];
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/toolkit/tasks' && method == 'GET') {
          return ApiHttpResponse(200, '{"tasks":[${tasks.join(',')}]}');
        }
        if (uri.path == '/api/v1/toolkit/tasks' && method == 'POST') {
          const item = '{"id":"1","title":"Ship API","done":false}';
          tasks.add(item);
          return ApiHttpResponse(201, '{"task":$item}');
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(
      MaterialApp(home: ToolkitScreen(client: client)),
    );
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextField, 'New Task'),
      'Ship API',
    );
    await tester.tap(find.text('Add Task'));
    await tester.pumpAndSettle();

    expect(find.text('Ship API'), findsOneWidget);
  });
}
