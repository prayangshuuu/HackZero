import 'package:flutter_test/flutter_test.dart';
import 'package:hackzero_flutter/services/api_client.dart';
import 'package:hackzero_flutter/services/health_service.dart';

void main() {
  test('HealthService returns true when /api/v1/health responds ok', () async {
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        expect(method, 'GET');
        expect(uri.path, '/api/v1/health');
        return ApiHttpResponse(200, '{"status":"ok"}');
      },
    );
    expect(await HealthService(client).checkHealth(), isTrue);
  });

  test('ApiClient parses structured contract errors', () async {
    final client = ApiClient(
      baseUrl: 'http://localhost:8000',
      transport: (method, uri, headers, body) async {
        return ApiHttpResponse(
          403,
          '{"error":{"code":"forbidden","message":"Admin access is required."}}',
        );
      },
    );
    expect(
      () => client.get('/dashboards/admin'),
      throwsA(
        isA<ApiException>()
            .having((e) => e.statusCode, 'statusCode', 403)
            .having((e) => e.code, 'code', 'forbidden'),
      ),
    );
  });
}
