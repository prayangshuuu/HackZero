import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/backend_page.dart';
import 'package:hackzero_flutter/screens/profile_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('Account settings uses the backend web flow', (tester) async {
    final client = ApiClient(baseUrl: 'https://example.test');
    await tester.pumpWidget(MaterialApp(home: ProfileScreen(client: client)));
    final page = tester.widget<BackendPage>(find.byType(BackendPage));
    expect(page.baseUrl, client.baseUrl);
    expect(page.path, '/dashboard/profile');
    expect(page.djangoPath, '/dashboard/account/');
    expect(page.laravelPath, '/profile');
    expect(find.text('Continue in browser'), findsOneWidget);
  });
}
