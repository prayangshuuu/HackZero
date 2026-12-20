import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/screens/dashboards_screen.dart';
import 'package:hackzero_flutter/services/api_client.dart';

void main() {
  testWidgets('DashboardsScreen renders user and admin dashboard sections',
      (tester) async {
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        if (uri.path == '/api/v1/dashboards/user') {
          return ApiHttpResponse(
            200,
            '{"role":"admin","user":{"id":"1","name":"Op","role":"admin"},"summary":{"projects":2,"tasks":3,"openTickets":1,"unreadNotifications":0}}',
          );
        }
        if (uri.path == '/api/v1/dashboards/admin') {
          return ApiHttpResponse(
            200,
            '{"role":"admin","user":{"id":"1","name":"Op","role":"admin"},"summary":{"openTickets":4,"auditEvents":9,"maintenanceMode":false},"queues":{"open":2,"inProgress":2,"resolved":1,"closed":0}}',
          );
        }
        return ApiHttpResponse(404, '{"error":{"code":"not_found","message":"Not found"}}');
      },
    );

    await tester.pumpWidget(
      MaterialApp(home: DashboardsScreen(client: client)),
    );
    await tester.pumpAndSettle();

    expect(find.text('User Dashboard'), findsOneWidget);
    expect(find.text('Admin Dashboard'), findsOneWidget);
    expect(find.text('Projects: 2'), findsOneWidget);
    expect(find.text('Audit events: 9'), findsOneWidget);
  });
}
