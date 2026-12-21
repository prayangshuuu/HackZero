import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/home_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('home omits retired destinations', (tester) async {
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        expect(uri.path, '/api/v1/health');
        return ApiHttpResponse(200, '{"status":"ok"}');
      },
    );

    await tester.pumpWidget(MaterialApp(home: HomeScreen(client: client)));
    await tester.pumpAndSettle();

    expect(find.textContaining('API healthy'), findsOneWidget);
    expect(find.text('Backend status'), findsOneWidget);
    for (final label in [
      'Workspace',
      'Role Dashboards',
      'Toolkit',
      'Billing'
    ]) {
      expect(find.widgetWithText(OutlinedButton, label), findsNothing);
    }
  });
}
