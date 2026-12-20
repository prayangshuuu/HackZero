import 'package:flutter/material.dart';

import '../services/api_client.dart';

class BillingScreen extends StatefulWidget {
  const BillingScreen({super.key, required this.client});

  final ApiClient client;

  @override
  State<BillingScreen> createState() => _BillingScreenState();
}

class _BillingScreenState extends State<BillingScreen> {
  List<dynamic> _plans = const [];
  Map<String, dynamic> _subscription = const {};
  List<dynamic> _invoices = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final plansRes = await widget.client.get('/billing/plans');
      final subRes = await widget.client.get('/billing/subscription');
      final invRes = await widget.client.get('/billing/invoices');
      if (mounted) {
        setState(() {
          _plans = plansRes['plans'] as List<dynamic>? ?? const [];
          _subscription =
              subRes['subscription'] as Map<String, dynamic>? ?? const {};
          _invoices = invRes['invoices'] as List<dynamic>? ?? const [];
        });
      }
    } on ApiException {
      // Ignore load error when unauthenticated
    }
  }

  Future<void> _subscribe(String planId) async {
    await widget.client.post('/billing/subscription', body: {'planId': planId});
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final currentPlanId = _subscription['planId']?.toString() ?? 'free';
    return Scaffold(
      appBar: AppBar(title: const Text('Billing & Plans')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Current plan: ${_subscription['planName'] ?? 'Free'} (${_subscription['status'] ?? 'active'})',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 12),
            for (final rawPlan in _plans) ...[
              Builder(builder: (context) {
                final plan = rawPlan as Map<String, dynamic>;
                final id = plan['id']?.toString() ?? '';
                final isCurrent = id == currentPlanId;
                return Card(
                  child: ListTile(
                    title: Text(plan['name']?.toString() ?? ''),
                    subtitle: Text('${plan['priceCents']} cents / mo'),
                    trailing: FilledButton(
                      onPressed: isCurrent ? null : () => _subscribe(id),
                      child: Text(isCurrent ? 'Current' : 'Select'),
                    ),
                  ),
                );
              }),
            ],
            const Divider(height: 28),
            Text(
              'Invoices (${_invoices.length})',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            for (final rawInv in _invoices) ...[
              Builder(builder: (context) {
                final inv = rawInv as Map<String, dynamic>;
                return ListTile(
                  title: Text(inv['invoiceNumber']?.toString() ?? ''),
                  subtitle: Text(
                    '${inv['planName']} · ${inv['currency']} ${inv['amountCents']} cents · ${inv['status']}',
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }
}
