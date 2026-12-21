import 'package:flutter/material.dart';

import '../services/api_client.dart';
import 'backend_page.dart';

class ReferralsScreen extends StatelessWidget {
  const ReferralsScreen({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return BackendPage(
      title: 'Referral program',
      baseUrl: client.baseUrl,
      path: '/dashboard/referrals',
      djangoPath: '/dashboard/referrals/',
      laravelPath: '/dashboard/referrals',
    );
  }
}
