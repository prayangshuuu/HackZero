import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class EmailSignInScreen extends StatelessWidget {
  const EmailSignInScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Email-code sign-in',
      baseUrl: client.baseUrl,
      path: '/sign-in/code',
      djangoPath: '/sign-in/code/',
      laravelPath: '/sign-in/code',
    );
  }
}
