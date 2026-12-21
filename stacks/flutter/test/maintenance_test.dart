import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/maintenance_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('MaintenanceScreen toggles maintenance', (tester) async {
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/maintenance' && method == 'GET') {
          return ApiHttpResponse(200, '{"enabled":false}');
        }
        if (uri.path == '/api/v1/maintenance' && method == 'PATCH') {
          return ApiHttpResponse(200, '{"enabled":true}');
        }
        return ApiHttpResponse(404, '{}');
      },
    );
    await tester.pumpWidget(
      MaterialApp(home: MaintenanceScreen(client: client)),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(Switch));
    await tester.pumpAndSettle();
    expect(find.text('Maintenance enabled.'), findsOneWidget);
  });
}
