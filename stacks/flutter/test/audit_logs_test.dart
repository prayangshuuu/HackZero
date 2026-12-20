import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/audit_logs_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('AuditLogsScreen renders audit log entries', (tester) async {
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/audit-logs' && method == 'GET') {
          return ApiHttpResponse(
            200,
            '{"logs":[{"id":"1","actorId":"1","actorName":"Operator","actorRole":"admin","action":"settings.updated","resourceType":"system_settings","resourceId":"1","summary":"Updated settings","changes":{},"createdAt":"2026-01-01T00:00:00Z"}]}',
          );
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(
      MaterialApp(home: AuditLogsScreen(client: client)),
    );
    await tester.pumpAndSettle();

    expect(find.text('settings.updated'), findsOneWidget);
    expect(find.textContaining('Updated settings'), findsOneWidget);
  });
}
