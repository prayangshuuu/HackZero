import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class HelpScreen extends StatelessWidget {
  const HelpScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Help & FAQ',
      baseUrl: client.baseUrl,
      path: '/help',
      djangoPath: '/help/',
      laravelPath: '/help',
    );
  }
}
