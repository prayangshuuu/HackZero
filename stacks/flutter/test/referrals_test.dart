import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/backend_page.dart';
import 'package:hackzero_flutter/screens/referrals_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('Referral program uses the backend web flow', (tester) async {
    final client = ApiClient(baseUrl: 'https://example.test');
    await tester.pumpWidget(MaterialApp(home: ReferralsScreen(client: client)));
    final page = tester.widget<BackendPage>(find.byType(BackendPage));
    expect(page.baseUrl, client.baseUrl);
    expect(page.path, '/dashboard/referrals');
    expect(page.djangoPath, '/dashboard/referrals/');
    expect(page.laravelPath, '/dashboard/referrals');
    expect(find.text('Continue in browser'), findsOneWidget);
  });
}
