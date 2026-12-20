import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/services/api_client.dart';
import 'package:hackzero_flutter/services/auth_service.dart';

void main() {
  test('AuthService demo sign-in stores bearer token and user role', () async {
    String? sentAuth;
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        sentAuth = headers['Authorization'];
        if (uri.path == '/api/v1/auth/token' && method == 'POST') {
          return ApiHttpResponse(
            201,
            '{"token":"tok-123","tokenType":"Bearer","expiresAt":"2027-01-01T00:00:00Z","user":{"id":"1","name":"Demo","role":"user"}}',
          );
        }
        if (uri.path == '/api/v1/me' && method == 'GET') {
          return ApiHttpResponse(
            200,
            '{"user":{"id":"1","name":"Demo","role":"user"}}',
          );
        }
        return ApiHttpResponse(204, '');
      },
    );

    final auth = AuthService(client);
    final user = await auth.signInDemo();
    expect(user.role, 'user');
    expect(client.token, 'tok-123');

    final me = await auth.fetchMe();
    expect(me.id, '1');
    expect(sentAuth, 'Bearer tok-123');

    await auth.signOut();
    expect(client.isAuthenticated, isFalse);
  });
}
