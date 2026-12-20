import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/billing_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('BillingScreen loads plans, subscribes, and lists invoices',
      (tester) async {
    var currentPlan = 'free';
    var currentPlanName = 'Free';
    final invoices = <String>[];

    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/billing/plans' && method == 'GET') {
          return ApiHttpResponse(
            200,
            '{"plans":[{"id":"free","name":"Free","priceCents":0},{"id":"pro","name":"Pro","priceCents":4900}]}',
          );
        }
        if (uri.path == '/api/v1/billing/subscription' && method == 'GET') {
          return ApiHttpResponse(
            200,
            '{"subscription":{"planId":"$currentPlan","planName":"$currentPlanName","status":"active"}}',
          );
        }
        if (uri.path == '/api/v1/billing/subscription' && method == 'POST') {
          currentPlan = 'pro';
          currentPlanName = 'Pro';
          const inv =
              '{"id":"1","invoiceNumber":"INV-2026-PRO1","planName":"Pro","currency":"USD","amountCents":4900,"status":"paid"}';
          invoices.add(inv);
          return ApiHttpResponse(
            201,
            '{"subscription":{"planId":"pro","planName":"Pro","status":"active"},"invoice":$inv}',
          );
        }
        if (uri.path == '/api/v1/billing/invoices' && method == 'GET') {
          return ApiHttpResponse(200, '{"invoices":[${invoices.join(',')}]}');
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(MaterialApp(home: BillingScreen(client: client)));
    await tester.pumpAndSettle();

    expect(find.text('Current plan: Free (active)'), findsOneWidget);

    await tester.tap(find.text('Select'));
    await tester.pumpAndSettle();

    expect(find.text('Current plan: Pro (active)'), findsOneWidget);
    expect(find.text('INV-2026-PRO1'), findsOneWidget);
  });
}
