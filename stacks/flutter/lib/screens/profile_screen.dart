import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Account settings',
      baseUrl: client.baseUrl,
      path: '/dashboard/profile',
      djangoPath: '/dashboard/account/',
      laravelPath: '/profile',
    );
  }
}
