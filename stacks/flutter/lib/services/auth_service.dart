import 'api_client.dart';

class ApiUser {
  ApiUser({required this.id, required this.name, required this.role});

  factory ApiUser.fromJson(Map<String, dynamic> json) {
    return ApiUser(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      role: json['role']?.toString() ?? 'user',
    );
  }

  final String id;
  final String name;
  final String role;

  bool get isAdmin => role == 'admin';
}

class AuthService {
  AuthService(this.client);

  final ApiClient client;
  ApiUser? currentUser;

  Future<ApiUser> signInDemo() async {
    final res = await client.post('/auth/token', body: {'intent': 'demo'});
    client.setToken(res['token']?.toString());
    final user = ApiUser.fromJson(res['user'] as Map<String, dynamic>);
    currentUser = user;
    return user;
  }

  Future<ApiUser> signInPassword(String login, String password) async {
    final res = await client.post('/auth/token', body: {
      'intent': 'password',
      'login': login,
      'password': password,
    });
    client.setToken(res['token']?.toString());
    final user = ApiUser.fromJson(res['user'] as Map<String, dynamic>);
    currentUser = user;
    return user;
  }

  Future<ApiUser> signInOperator(String operatorToken) async {
    final res = await client.post('/auth/token', body: {
      'intent': 'operator',
      'token': operatorToken,
    });
    client.setToken(res['token']?.toString());
    final user = ApiUser.fromJson(res['user'] as Map<String, dynamic>);
    currentUser = user;
    return user;
  }

  Future<ApiUser> fetchMe() async {
    final res = await client.get('/me');
    final user = ApiUser.fromJson(res['user'] as Map<String, dynamic>);
    currentUser = user;
    return user;
  }

  Future<void> signOut() async {
    try {
      await client.delete('/auth/token');
    } finally {
      client.setToken(null);
      currentUser = null;
    }
  }
}
