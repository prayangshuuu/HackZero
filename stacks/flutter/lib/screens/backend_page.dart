import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config/api_config.dart';

Uri backendPageUri(String baseUrl, String path) {
  final base = Uri.parse(baseUrl);
  if (!base.hasAuthority ||
      base.host.isEmpty ||
      base.userInfo.isNotEmpty ||
      (base.scheme != 'https' && base.scheme != 'http')) {
    throw const FormatException('Configure a valid HTTP or HTTPS backend URL.');
  }
  final prefix = base.path.endsWith('/')
      ? base.path.substring(0, base.path.length - 1)
      : base.path;
  return Uri(
    scheme: base.scheme,
    host: base.host,
    port: base.hasPort ? base.port : null,
    path: '$prefix$path',
  );
}

class BackendPage extends StatelessWidget {
  const BackendPage({
    super.key,
    required this.title,
    required this.baseUrl,
    required this.path,
    this.djangoPath,
    this.laravelPath,
    this.openUrl = launchUrl,
  });

  final String title;
  final String baseUrl;
  final String path;
  final String? djangoPath;
  final String? laravelPath;
  final Future<bool> Function(Uri) openUrl;

  Future<void> open(BuildContext context) async {
    final destination = switch (ApiConfig.backendStack) {
      'django' => djangoPath ?? path,
      'laravel' => laravelPath ?? path,
      _ => path,
    };
    try {
      if (await openUrl(backendPageUri(baseUrl, destination))) return;
    } on FormatException {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Configure a valid backend URL.')),
      );
      return;
    } on PlatformException {
      // The browser may be unavailable on this device.
    }
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open your browser.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: Center(
        child: FilledButton.icon(
          onPressed: () => open(context),
          icon: const Icon(Icons.open_in_browser),
          label: const Text('Continue in browser'),
        ),
      ),
    );
  }
}
