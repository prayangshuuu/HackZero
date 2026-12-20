import 'api_client.dart';

class HealthService {
  HealthService(this.client);

  final ApiClient client;

  Future<bool> checkHealth() async {
    final res = await client.get('/health');
    return res['status'] == 'ok';
  }
}
