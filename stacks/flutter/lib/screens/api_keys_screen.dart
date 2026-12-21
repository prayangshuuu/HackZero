import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class ApiKeysScreen extends StatelessWidget {
  const ApiKeysScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'API keys',
      baseUrl: client.baseUrl,
      path: '/dashboard/api-keys',
      djangoPath: '/dashboard/api-keys/',
      laravelPath: '/profile/api-tokens',
    );
  }
}
