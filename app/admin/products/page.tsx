import { DataService } from "@/lib/services/data-service";
import { ProductManagementClient } from "./ProductManagementClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([
    DataService.getProducts(false),
    DataService.getProductCategories(),
  ]);

  return (
    <ProductManagementClient
      initialProducts={products}
      initialCategories={categories}
    />
  );
}
