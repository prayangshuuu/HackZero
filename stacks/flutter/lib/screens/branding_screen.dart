import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class BrandingScreen extends StatelessWidget {
  const BrandingScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Branding',
      baseUrl: client.baseUrl,
      path: '/dashboard/branding',
      djangoPath: '/dashboard/branding/',
      laravelPath: '/dashboard/branding',
    );
  }
}
