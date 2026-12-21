import 'package:flutter/material.dart';

import '../config/api_config.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';

class SignInScreen extends StatefulWidget {
  const SignInScreen(
      {super.key, required this.client, required this.onSignedIn});

  final ApiClient client;
  final ValueChanged<ApiUser> onSignedIn;

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> {
  final _loginController = TextEditingController();
  final _passwordController = TextEditingController();
  final _operatorController = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _loginController.dispose();
    _passwordController.dispose();
    _operatorController.dispose();
    super.dispose();
  }

  Future<void> _run(Future<ApiUser> Function() action) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final user = await action();
      if (!mounted) return;
      widget.onSignedIn(user);
      Navigator.of(context).pop();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (e) {
      if (mounted) setState(() => _error = 'Could not sign in. Try again.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = AuthService(widget.client);
    final isTypeScript = ApiConfig.backendStack == 'typescript';
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    final panel = dark ? BrandColors.coral : BrandColors.jet;
    final ink = dark ? BrandColors.jet : BrandColors.floral;
    final accent = dark ? BrandColors.jet : BrandColors.coral;
    return Scaffold(
      backgroundColor: panel,
      body: SafeArea(
        bottom: false,
        child: ListView(
          children: [
            Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 488),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 12, 24, 32),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          BackButton(color: ink),
                          Text('HackZero',
                              style: theme.textTheme.titleLarge
                                  ?.copyWith(color: ink)),
                          Text('.',
                              style: theme.textTheme.titleLarge
                                  ?.copyWith(color: accent)),
                        ],
                      ),
                      const SizedBox(height: 24),
                      Text('Sign in',
                          style: theme.textTheme.displayLarge
                              ?.copyWith(color: ink)),
                      const SizedBox(height: 24),
                      Row(
                        children: [
                          for (final width in [36.0, 52.0, 24.0])
                            Container(
                              width: width,
                              height: 4,
                              margin: const EdgeInsets.only(right: 8),
                              decoration: BoxDecoration(
                                  color: accent,
                                  borderRadius: BorderRadius.circular(4)),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
            DecoratedBox(
              decoration: BoxDecoration(
                color: theme.scaffoldBackgroundColor,
                borderRadius:
                    const BorderRadius.vertical(top: Radius.circular(28)),
              ),
              child: SafeArea(
                top: false,
                child: Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 488),
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: AutofillGroup(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (_error != null)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 12),
                                child: Semantics(
                                    liveRegion: true,
                                    child: Text(_error!,
                                        style: TextStyle(
                                            color: theme.colorScheme.error))),
                              ),
                            ...[
                              TextField(
                                controller: _loginController,
                                autofillHints: const [AutofillHints.username],
                                textInputAction: TextInputAction.next,
                                decoration: const InputDecoration(
                                    labelText: 'Username or Email'),
                              ),
                              const SizedBox(height: 12),
                              TextField(
                                controller: _passwordController,
                                obscureText: true,
                                autofillHints: const [AutofillHints.password],
                                decoration: const InputDecoration(
                                    labelText: 'Password'),
                              ),
                              const SizedBox(height: 16),
                              FilledButton(
                                onPressed: _loading
                                    ? null
                                    : () => _run(() => auth.signInPassword(
                                        _loginController.text.trim(),
                                        _passwordController.text)),
                                child: const Text('Sign In with Password'),
                              ),
                            ],
                            if (isTypeScript) ...[
                              const SizedBox(height: 16),
                              TextField(
                                controller: _operatorController,
                                obscureText: true,
                                decoration: const InputDecoration(
                                    labelText: 'Operator Token'),
                              ),
                              const SizedBox(height: 16),
                              FilledButton(
                                onPressed: _loading
                                    ? null
                                    : () => _run(() => auth.signInOperator(
                                        _operatorController.text.trim())),
                                child: const Text('Sign In as Operator'),
                              ),
                            ],
                            const Divider(height: 32),
                            OutlinedButton(
                              onPressed:
                                  _loading ? null : () => _run(auth.signInDemo),
                              child:
                                  const Text('Demo Member (member@demo.local)'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
