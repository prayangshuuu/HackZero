import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/backend_page.dart';

void main() {
  testWidgets('opens the configured backend by request', (tester) async {
    Uri? opened;
    await tester.pumpWidget(MaterialApp(
      home: BackendPage(
        title: 'Account',
        baseUrl: 'https://example.test/app/',
        path: '/account',
        openUrl: (uri) async {
          opened = uri;
          return true;
        },
      ),
    ));
    await tester.tap(find.text('Continue in browser'));
    await tester.pump();
    expect(opened.toString(), 'https://example.test/app/account');
  });

  test('rejects non-web schemes and embedded credentials', () {
    for (final url in ['file:///example', 'https://user@example.test']) {
      expect(() => backendPageUri(url, '/account'), throwsFormatException);
    }
  });
}
