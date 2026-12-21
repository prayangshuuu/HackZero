import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/backend_page.dart';
import 'package:hackzero_flutter/screens/email_sign_in_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('Email-code sign-in uses the backend web flow', (tester) async {
    final client = ApiClient(baseUrl: 'https://example.test');
    await tester
        .pumpWidget(MaterialApp(home: EmailSignInScreen(client: client)));
    final page = tester.widget<BackendPage>(find.byType(BackendPage));
    expect(page.baseUrl, client.baseUrl);
    expect(page.path, '/sign-in/code');
    expect(page.djangoPath, '/sign-in/code/');
    expect(page.laravelPath, '/sign-in/code');
    expect(find.text('Continue in browser'), findsOneWidget);
  });
}
