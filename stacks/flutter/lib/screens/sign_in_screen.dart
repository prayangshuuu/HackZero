import 'package:flutter/material.dart';

import '../config/api_config.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';

class SignInScreen extends StatefulWidget {
  const SignInScreen({super.key, required this.client, required this.onSignedIn});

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
      setState(() => _error = e.message);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = AuthService(widget.client);
    final isTypeScript = ApiConfig.backendStack == 'typescript';
    return Scaffold(
      appBar: AppBar(title: const Text('Sign In')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(
                _error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ),
          FilledButton(
            onPressed: _loading ? null : () => _run(auth.signInDemo),
            child: const Text('Demo Member (member@demo.local)'),
          ),
          const Divider(height: 32),
          if (!isTypeScript) ...[
            TextField(
              controller: _loginController,
              decoration: const InputDecoration(labelText: 'Username or Email'),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _passwordController,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Password'),
            ),
            const SizedBox(height: 12),
            OutlinedButton(
              onPressed: _loading
                  ? null
                  : () => _run(() => auth.signInPassword(
                        _loginController.text.trim(),
                        _passwordController.text,
                      )),
              child: const Text('Sign In with Password'),
            ),
          ] else ...[
            TextField(
              controller: _operatorController,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Operator Token'),
            ),
            const SizedBox(height: 12),
            OutlinedButton(
              onPressed: _loading
                  ? null
                  : () => _run(
                        () => auth.signInOperator(_operatorController.text.trim()),
                      ),
              child: const Text('Sign In as Operator'),
            ),
          ],
        ],
      ),
    );
  }
}
