import 'dart:convert';
import 'dart:io';

import '../config/api_config.dart';

class ApiException implements Exception {
  ApiException(this.statusCode, this.code, this.message);

  final int statusCode;
  final String code;
  final String message;

  @override
  String toString() => 'ApiException($statusCode, $code): $message';
}

typedef HttpTransport = Future<ApiHttpResponse> Function(
  String method,
  Uri uri,
  Map<String, String> headers,
  String? body,
);

class ApiHttpResponse {
  ApiHttpResponse(this.statusCode, this.body);

  final int statusCode;
  final String body;
}

class ApiClient {
  ApiClient({
    this.baseUrl = ApiConfig.baseUrl,
    HttpTransport? transport,
  }) : _transport = transport ?? _defaultTransport;

  final String baseUrl;
  final HttpTransport _transport;
  String? _token;

  String? get token => _token;
  bool get isAuthenticated => _token != null && _token!.isNotEmpty;

  void setToken(String? value) {
    _token = value;
  }

  static Future<ApiHttpResponse> _defaultTransport(
    String method,
    Uri uri,
    Map<String, String> headers,
    String? body,
  ) async {
    final client = HttpClient();
    try {
      final request = await client.openUrl(method, uri);
      headers.forEach(request.headers.set);
      if (body != null) {
        request.write(body);
      }
      final response = await request.close();
      final text = await response.transform(utf8.decoder).join();
      return ApiHttpResponse(response.statusCode, text);
    } finally {
      client.close(force: true);
    }
  }

  Uri _uri(String path, [Map<String, String>? query]) {
    final cleanBase = baseUrl.endsWith('/')
        ? baseUrl.substring(0, baseUrl.length - 1)
        : baseUrl;
    final cleanPath = path.startsWith('/') ? path : '/$path';
    final parsed = Uri.parse('$cleanBase/api/v1$cleanPath');
    if (query == null || query.isEmpty) {
      return parsed;
    }
    return parsed.replace(queryParameters: query);
  }

  Future<Map<String, dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? jsonBody,
    Map<String, String>? query,
  }) async {
    final headers = <String, String>{
      'Accept': 'application/json',
      if (jsonBody != null) 'Content-Type': 'application/json',
      if (_token != null && _token!.isNotEmpty)
        'Authorization': 'Bearer $_token',
    };
    final res = await _transport(
      method,
      _uri(path, query),
      headers,
      jsonBody != null ? jsonEncode(jsonBody) : null,
    );
    if (res.statusCode == 204 || res.body.trim().isEmpty) {
      if (res.statusCode >= 400) {
        throw ApiException(res.statusCode, 'invalid_request', 'Request failed');
      }
      return <String, dynamic>{};
    }
    final decoded = jsonDecode(res.body);
    if (decoded is! Map<String, dynamic>) {
      throw ApiException(
        res.statusCode,
        'invalid_request',
        'Unexpected response payload.',
      );
    }
    if (res.statusCode >= 400) {
      final err = decoded['error'];
      if (err is Map<String, dynamic>) {
        throw ApiException(
          res.statusCode,
          err['code']?.toString() ?? 'invalid_request',
          err['message']?.toString() ?? 'Request failed.',
        );
      }
      throw ApiException(res.statusCode, 'invalid_request', 'Request failed.');
    }
    return decoded;
  }

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, String>? query,
  }) =>
      request('GET', path, query: query);

  Future<Map<String, dynamic>> post(
    String path, {
    Map<String, dynamic>? body,
  }) =>
      request('POST', path, jsonBody: body);

  Future<Map<String, dynamic>> patch(
    String path, {
    Map<String, dynamic>? body,
  }) =>
      request('PATCH', path, jsonBody: body);

  Future<void> delete(String path) => request('DELETE', path);
}
