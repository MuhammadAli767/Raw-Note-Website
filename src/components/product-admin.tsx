import type { Product, ProductVariant, ProductImage, Category } from "@prisma/client";
import { AdminForm } from "./admin-form";
import { saveProduct, saveVariant, adjustStock, saveImage } from "@/actions/admin-catalogue";
import { sizes } from "@/lib/initial-products";
import { hasCloudinary } from "@/lib/product-images";

export function ProductForm({ product, categories }: { product?: Product & { category: Category | null }; categories: Category[] }) {
  return <AdminForm action={saveProduct.bind(null, product?.id ?? null)} text={product ? "Save Product" : "Create Product"}>
    <div className="field-grid">
      <label>Name<input name="name" defaultValue={product?.name} required maxLength={90}/></label>
      <label>Slug<input name="slug" defaultValue={product?.slug} required maxLength={90}/></label>
      <label>Fragrance family<input name="category" list="product-families" defaultValue={product?.category?.name} maxLength={80}/></label>
      <datalist id="product-families">{categories.map(category => <option key={category.id} value={category.name}/>)}</datalist>
      <label>Status<select name="status" defaultValue={product?.status ?? "DRAFT"}><option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option></select></label>
      <label className="field-full">Short description<input name="shortDescription" defaultValue={product?.shortDescription} required maxLength={280}/></label>
      <label className="field-full">Full description<textarea name="description" rows={4} defaultValue={product?.description} required maxLength={6500}/></label>
      <label>Top notes<input name="topNotes" defaultValue={product?.topNotes.join(", ")} maxLength={600} placeholder="Separate notes with commas"/></label>
      <label>Heart notes<input name="heartNotes" defaultValue={product?.heartNotes.join(", ")} maxLength={600}/></label>
      <label>Base notes<input name="baseNotes" defaultValue={product?.baseNotes.join(", ")} maxLength={600}/></label>
      <label>SEO title<input name="seoTitle" defaultValue={product?.seoTitle ?? ""} maxLength={90}/></label>
      <label className="field-full">SEO description<input name="seoDescription" defaultValue={product?.seoDescription ?? ""} maxLength={250}/></label>
      <label className="check"><input name="featured" type="checkbox" defaultChecked={product?.featured}/> Featured on home</label>
      <label className="check"><input name="sample" type="checkbox" defaultChecked={product?.sample}/> Contains demo data</label>
    </div>
  </AdminForm>;
}

export function VariantForm({ productId, variant, available }: { productId: string; variant?: ProductVariant; available: readonly number[] }) {
  return <AdminForm action={saveVariant.bind(null, productId, variant?.id ?? null)} text={variant ? "Save Variant" : "Add Variant"}>
    <div className="field-grid">
      <label>Bottle size<select name="sizeMl" defaultValue={variant?.sizeMl ?? available[0]}>{sizes.map(size => <option key={size}
        disabled={variant?.sizeMl !== size && !available.includes(size)} value={size}>{size} ml</option>)}</select></label>
      <label>SKU<input name="sku" required maxLength={60} defaultValue={variant?.sku}/></label>
      <label>Price (PKR)<input name="price" inputMode="decimal" required defaultValue={variant ? (variant.price / 100).toFixed(2) : ""}/></label>
      <label className="check"><input name="active" type="checkbox" defaultChecked={variant?.active}/> Active</label>
    </div>
  </AdminForm>;
}

export function StockForm({ variant }: { variant: Pick<ProductVariant, "id"> }) {
  return <AdminForm action={adjustStock.bind(null, variant.id)} text="Record Adjustment">
    <div className="field-grid"><label>Adjustment<input name="delta" inputMode="numeric" placeholder="Example: -2 or 10" required/></label>
      <label>Reason<input name="reason" maxLength={220} required/></label></div>
  </AdminForm>;
}

export function ImageForm({ productId, image, position }: { productId: string; image?: ProductImage; position: number }) {
  const action = saveImage.bind(null, productId, image?.id ?? null);
  return <div className="stack">
    <AdminForm action={action} text={image ? "Save Image" : "Add Image"}>
      <div className="field-grid">
        <label>Image URL<input name="url" defaultValue={image?.url} placeholder="/images/products/…"/></label>
        <label>Alt text<input name="alt" required defaultValue={image?.alt} maxLength={180}/></label>
        <label>Display position<input name="position" type="number" min={0} max={100} defaultValue={image?.position ?? position}/></label>
        {hasCloudinary() && <label>Upload (up to 1.5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" name="file"/></label>}
      </div>
    </AdminForm>
    {image && <details><summary>Remove image</summary><AdminForm action={action} text="Remove Image">
      <input type="hidden" name="remove" value="1"/><p>Remove {image.alt} from this product’s gallery?</p>
    </AdminForm></details>}
  </div>;
}

