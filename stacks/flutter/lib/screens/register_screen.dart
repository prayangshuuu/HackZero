import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class RegisterScreen extends StatelessWidget {
  const RegisterScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Create account',
      baseUrl: client.baseUrl,
      path: '/register',
      djangoPath: '/register/',
      laravelPath: '/register',
    );
  }
}
