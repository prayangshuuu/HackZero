import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class UsersScreen extends StatelessWidget {
  const UsersScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'User management',
      baseUrl: client.baseUrl,
      path: '/dashboard/users',
      djangoPath: '/dashboard/users/',
      laravelPath: '/dashboard/users',
    );
  }
}
