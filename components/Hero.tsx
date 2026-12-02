import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero-editorial" aria-labelledby="hero-title">
      <div className="hero-photo" aria-hidden="true" />
      <div className="hero-copy">
        <span className="hero-kicker">ELAYEN · Колекция 2026</span>
        <h1 id="hero-title" className="hero-title">
          Стилът е в
          <br />
          детайлите.
        </h1>
        <p className="hero-description">
          Подбрани силуети, спокойни цветове и модерна елегантност за всеки ден.
        </p>
        <div className="hero-actions">
          <Link href="/products" className="button-primary">
            Разгледай колекцията
          </Link>
          <span className="hero-note">Мода с характер. Всеки ден.</span>
        </div>
      </div>
      <span className="hero-index" aria-hidden="true">01 / 03</span>
    </section>
  );
}