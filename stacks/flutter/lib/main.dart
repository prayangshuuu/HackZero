import 'package:flutter/material.dart';

import 'screens/home_screen.dart';
import 'services/api_client.dart';
import 'theme/app_theme.dart';

void main() {
  runApp(HackZeroApp(client: ApiClient()));
}

class HackZeroApp extends StatelessWidget {
  const HackZeroApp({super.key, required this.client});

  final ApiClient client;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HackZero',
      theme: buildAppTheme(),
      darkTheme: buildDarkAppTheme(),
      home: HomeScreen(client: client),
    );
  }
}
