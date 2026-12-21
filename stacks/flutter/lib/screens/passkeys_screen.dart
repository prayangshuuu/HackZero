import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class PasskeysScreen extends StatelessWidget {
  const PasskeysScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Passkeys',
      baseUrl: client.baseUrl,
      path: '/dashboard/passkeys',
      djangoPath: '/dashboard/passkeys/',
      laravelPath: '/profile/passkeys',
    );
  }
}
