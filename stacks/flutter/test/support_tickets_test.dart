import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/support_tickets_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('SupportTicketsScreen lists and creates tickets', (tester) async {
    final tickets = <String>[];
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/support-tickets' && method == 'GET') {
          return ApiHttpResponse(200, '{"tickets":[${tickets.join(',')}]}');
        }
        if (uri.path == '/api/v1/support-tickets' && method == 'POST') {
          const item =
              '{"id":"1","subject":"Help me","description":"Details","status":"open","priority":"medium","requesterId":"1","requesterName":"Demo","assignedToId":null,"assignedToName":null,"staffNotes":"","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}';
          tickets.add(item);
          return ApiHttpResponse(201, '{"ticket":$item}');
        }
        return ApiHttpResponse(404, '{}');
      },
    );

    await tester.pumpWidget(
      MaterialApp(home: SupportTicketsScreen(client: client)),
    );
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextField, 'Subject'),
      'Help me',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Description'),
      'Details',
    );
    await tester.tap(find.text('Create Ticket'));
    await tester.pumpAndSettle();

    expect(find.text('Help me'), findsOneWidget);
  });
}
