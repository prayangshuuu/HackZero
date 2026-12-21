import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/sign_in_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('HackZero sign-in fits a narrow viewport and scrolls to demo', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 480));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      MaterialApp(
        home: SignInScreen(client: ApiClient(), onSignedIn: (_) {}),
      ),
    );
    expect(find.text('HackZero'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    final demo =
        find.widgetWithText(OutlinedButton, 'Demo Member (member@demo.local)');
    await tester.scrollUntilVisible(demo, 180,
        scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    expect(demo.hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
