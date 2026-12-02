import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero-editorial">
      <div className="hero-copy">
        <span className="hero-kicker">ELAYEN · Колекция 2026</span>
        <h1 className="hero-title">Стилът е в<br />детайлите.</h1>
        <p className="hero-description">
          Подбрани силуети, спокойни цветове и модерна елегантност за всеки ден.
        </p>
        <Link href="/products" className="button-primary">
          Разгледай колекцията
        </Link>
      </div>
    </section>
  );
}