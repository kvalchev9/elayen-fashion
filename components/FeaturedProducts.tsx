import ProductCard from "./ProductCard";
import { prisma } from "@/lib/prisma";

export default async function FeaturedProducts() {
  const featuredProducts = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    take: 4,
  });

  return (
    <section className="mx-auto max-w-7xl px-6 py-20 md:px-8 md:py-28">
      <div className="mb-10 flex flex-col items-center text-center">
        <p className="admin-eyebrow">Подбрано за теб</p>
        <h2 className="section-heading">Нови предложения</h2>
        <p className="section-intro !mb-0">Актуални модели, които заслужават място в гардероба ти.</p>
      </div>
      {featuredProducts.length ? (
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} id={product.id} title={product.name} price={product.price} oldPrice={product.oldPrice} image={product.image} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-[#827c72]">Новата колекция скоро ще бъде тук.</p>
      )}
    </section>
  );
}