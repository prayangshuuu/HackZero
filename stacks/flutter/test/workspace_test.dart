import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/workspace_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('WorkspaceScreen lists and adds projects', (tester) async {
    final projects = <String>[];
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/workspace/projects' && method == 'GET') {
          return ApiHttpResponse(200, '{"projects":[${projects.join(',')}]}');
        }
        if (uri.path == '/api/v1/workspace/projects' && method == 'POST') {
          const item = '{"id":"1","title":"Demo Project","notes":""}';
          projects.add(item);
          return ApiHttpResponse(201, '{"project":$item}');
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(
      MaterialApp(home: WorkspaceScreen(client: client)),
    );
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextField, 'New Project Title'),
      'Demo Project',
    );
    await tester.tap(find.text('Add Project'));
    await tester.pumpAndSettle();

    expect(find.text('Demo Project'), findsOneWidget);
  });
}
