import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/system_settings_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('SystemSettingsScreen loads and updates settings',
      (tester) async {
    String? patchedName;
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/settings' && method == 'GET') {
          return ApiHttpResponse(
            200,
            '{"settings":{"appName":"HackZero","tagline":"Starter","primaryColor":"#0f172a","supportEmail":"s@h.local","maintenanceMode":false,"allowDemoAccess":true,"integrations":{"webhooksEnabled":false,"webhookUrl":"","emailNotifications":true,"aiAssistantEnabled":true},"updatedAt":"2026-01-01T00:00:00Z"}}',
          );
        }
        if (uri.path == '/api/v1/settings' && method == 'PATCH') {
          patchedName = body;
          return ApiHttpResponse(
            200,
            '{"settings":{"appName":"HackZero Pro","tagline":"Starter","primaryColor":"#0f172a","supportEmail":"s@h.local","maintenanceMode":false,"allowDemoAccess":true,"integrations":{"webhooksEnabled":false,"webhookUrl":"","emailNotifications":true,"aiAssistantEnabled":true},"updatedAt":"2026-01-01T00:00:00Z"}}',
          );
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(
      MaterialApp(home: SystemSettingsScreen(client: client)),
    );
    await tester.pumpAndSettle();

    expect(find.text('HackZero'), findsOneWidget);
    await tester.tap(find.text('Save Settings (Admin)'));
    await tester.pumpAndSettle();

    expect(patchedName, isNotNull);
    expect(find.text('Settings saved.'), findsOneWidget);
  });
}
