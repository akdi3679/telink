import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers/profile_providers.dart';
import 'product_editor_page.dart';

final productsProvider = FutureProvider<List<Map<String, dynamic>>>((ref) async {
  return ref.read(profileItemsRepositoryProvider).listProducts();
});

class ProductsListPage extends ConsumerWidget {
  const ProductsListPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(productsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Products')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => Navigator.of(context).push(MaterialPageRoute(
          builder: (_) => const ProductEditorPage(),
        )),
        child: const Icon(Icons.add),
      ),
      body: async.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (list) {
          if (list.isEmpty) {
            return const Center(child: Text('No products yet. Tap + to add one.'));
          }
          return ListView.separated(
            itemCount: list.length,
            separatorBuilder: (_, __) => const Divider(height: 1),
            itemBuilder: (ctx, i) {
              final p = list[i];
              final price = p['price'];
              final currency = (p['currency'] ?? '').toString();
              return ListTile(
                leading: const Icon(Icons.inventory_2_outlined),
                title: Text((p['name'] as String?) ?? ''),
                subtitle: price != null ? Text('$price $currency') : null,
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () async {
                    await ref.read(profileItemsRepositoryProvider).deleteProduct(p['id'] as String);
                    ref.invalidate(productsProvider);
                    ref.invalidate(myProfileFullProvider);
                  },
                ),
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => ProductEditorPage(existing: p),
                )),
              );
            },
          );
        },
      ),
    );
  }
}
