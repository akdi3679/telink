import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers/profile_providers.dart';
import 'products_list_page.dart';

class ProductEditorPage extends ConsumerStatefulWidget {
  final Map<String, dynamic>? existing;
  const ProductEditorPage({this.existing, super.key});
  @override
  ConsumerState<ProductEditorPage> createState() => _ProductEditorPageState();
}

class _ProductEditorPageState extends ConsumerState<ProductEditorPage> {
  late final _name = TextEditingController(text: (widget.existing?['name'] as String?) ?? '');
  late final _desc = TextEditingController(text: (widget.existing?['description'] as String?) ?? '');
  late final _price = TextEditingController(text: (widget.existing?['price']?.toString()) ?? '');
  late final _currency = TextEditingController(text: (widget.existing?['currency'] as String?) ?? 'TND');
  late final _imageUrl = TextEditingController(text: (widget.existing?['imageUrl'] as String?) ?? '');
  late final _category = TextEditingController(text: (widget.existing?['category'] as String?) ?? '');
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_name, _desc, _price, _currency, _imageUrl, _category]) { c.dispose(); }
    super.dispose();
  }

  Future<void> _save() async {
    if (_name.text.trim().isEmpty) {
      setState(() => _error = 'Name is required');
      return;
    }
    setState(() { _saving = true; _error = null; });
    final body = <String, dynamic>{ 'name': _name.text.trim() };
    if (_desc.text.trim().isNotEmpty) body['description'] = _desc.text.trim();
    if (_price.text.trim().isNotEmpty) body['price'] = double.tryParse(_price.text.trim());
    if (_currency.text.trim().isNotEmpty) body['currency'] = _currency.text.trim().toUpperCase();
    if (_imageUrl.text.trim().isNotEmpty) body['imageUrl'] = _imageUrl.text.trim();
    if (_category.text.trim().isNotEmpty) body['category'] = _category.text.trim();
    try {
      final repo = ref.read(profileItemsRepositoryProvider);
      if (widget.existing == null) {
        await repo.createProduct(body);
      } else {
        await repo.updateProduct(widget.existing!['id'] as String, body);
      }
      ref.invalidate(productsProvider);
      ref.invalidate(myProfileFullProvider);
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      String msg = 'Save failed.';
      if (e is DioException && e.response?.data is Map) {
        final m = (e.response!.data as Map)['message'];
        if (m is String && m.isNotEmpty) msg = m;
      }
      if (mounted) setState(() => _error = msg);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.existing == null ? 'New product' : 'Edit product'),
        actions: [
          TextButton(
            onPressed: _saving ? null : _save,
            child: _saving ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Save'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(controller: _name, decoration: const InputDecoration(labelText: 'Name', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _desc, maxLines: 3, decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(flex: 2, child: TextField(controller: _price, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Price', border: OutlineInputBorder()))),
            const SizedBox(width: 8),
            Expanded(child: TextField(controller: _currency, maxLength: 3, decoration: const InputDecoration(labelText: 'Currency', border: OutlineInputBorder(), counterText: ''))),
          ]),
          const SizedBox(height: 12),
          TextField(controller: _imageUrl, decoration: const InputDecoration(labelText: 'Image URL (optional)', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _category, decoration: const InputDecoration(labelText: 'Category (optional)', border: OutlineInputBorder())),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
          const SizedBox(height: 24),
          FilledButton(onPressed: _saving ? null : _save, child: const Text('Save')),
        ],
      ),
    );
  }
}
