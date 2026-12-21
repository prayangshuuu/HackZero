import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/backend_page.dart';
import 'package:hackzero_flutter/screens/api_keys_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('API keys uses the backend web flow', (tester) async {
    final client = ApiClient(baseUrl: 'https://example.test');
    await tester.pumpWidget(MaterialApp(home: ApiKeysScreen(client: client)));
    final page = tester.widget<BackendPage>(find.byType(BackendPage));
    expect(page.baseUrl, client.baseUrl);
    expect(page.path, '/dashboard/api-keys');
    expect(page.djangoPath, '/dashboard/api-keys/');
    expect(page.laravelPath, '/profile/api-tokens');
    expect(find.text('Continue in browser'), findsOneWidget);
  });
}
