import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AddToCartButton from "@/components/AddToCartButton";
import ProductGallery from "@/components/ProductGallery";
import ProductDescription from "@/components/ProductDescription";
import WishlistButton from "@/components/WishlistButton";

type Props = { params: Promise<{ id: string }> };

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  if (!product) notFound();

  const sizes = product.sizes ? product.sizes.split(",") : [];
  const colors = product.colors ? product.colors.split(",") : [];
  const galleryImages = product.images.length
    ? product.images.map((item) => item.url)
    : product.image ? [product.image] : [];

  return (
    <main className="product-detail-page mx-auto max-w-6xl px-8 py-16">
      <div className="product-detail-layout grid gap-10 md:grid-cols-2">
        <ProductGallery images={galleryImages} alt={product.name} />
        <div className="product-detail-content">
          <div className="product-detail-title-row flex items-start justify-between gap-4">
            <h1 className="product-detail-title">{product.name}</h1>
            <WishlistButton
              product={{ id: product.id, name: product.name, price: product.price, image: product.image }}
              className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#e6e1d8] bg-white p-3 text-black shadow-sm transition hover:scale-105"
              iconSize={22}
            />
          </div>
          <div className="product-detail-price mt-6">
            {product.oldPrice && product.oldPrice > product.price ? (
              <>
                <div className="flex items-center gap-4">
                  <p className="text-2xl text-gray-500 line-through">{product.oldPrice.toFixed(2)} €</p>
                  <span className="rounded bg-red-600 px-3 py-1 text-sm font-bold text-white">
                    -{Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%
                  </span>
                </div>
                <p className="mt-2 text-3xl font-semibold text-red-600">{product.price.toFixed(2)} €</p>
              </>
            ) : (
              <p className="text-3xl font-semibold">{product.price.toFixed(2)} €</p>
            )}
          </div>
          <p className="product-detail-category mt-3">{product.category}</p>
          <div className="product-detail-stock mt-6">
            {product.stock > 0
              ? <p className="font-semibold text-green-600">Наличност: {product.stock} бр.</p>
              : <p className="font-semibold text-red-600">Изчерпан продукт</p>}
          </div>
          <ProductDescription description={product.description} />
          <AddToCartButton
            id={product.id}
            name={product.name}
            price={product.price}
            image={product.image}
            sizes={sizes}
            colors={colors}
            stock={product.stock}
          />
        </div>
      </div>
    </main>
  );
}
