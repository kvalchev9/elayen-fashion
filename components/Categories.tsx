import Image from "next/image";
import Link from "next/link";

const categories = [
  { title: "Дамска мода", slug: "Дамски", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000" },
  { title: "Мъжка мода", slug: "Мъжки", image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000" },
  { title: "Аксесоари", slug: "Аксесоари", image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=1000" },
];

export default function Categories() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 md:px-8 md:py-28">
      <div className="mb-10 text-center">
        <p className="admin-eyebrow">Открий своя стил</p>
        <h2 className="section-heading">Колекции</h2>
        <p className="section-intro">Подбрани категории за гардероб с характер.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.slug}
            href={"/products?category=" + encodeURIComponent(category.slug)}
            className="category-tile group"
          >
            <Image src={category.image} alt={category.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
            <div className="category-tile-overlay" />
            <h3 className="category-tile-title">{category.title}</h3>
          </Link>
        ))}
      </div>
    </section>
  );
}