import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero-editorial christmas-hero" aria-labelledby="hero-title">
      <div className="hero-photo" aria-hidden="true" />
      <div className="hero-copy">
        <span className="hero-kicker">ELAYEN · Празнична селекция</span>
        <h1 id="hero-title" className="hero-title">
          Магията е в
          <br />
          детайлите.
        </h1>
        <p className="hero-description">
          Специални моменти, красиви срещи и стил, който остава. Открий своята празнична визия с ELAYEN.
        </p>
        <div className="hero-actions">
          <Link href="/products" className="button-primary christmas-hero-button">
            Открий празничната селекция
          </Link>
          <span className="hero-note">С топлина и стил · ELAYEN</span>
        </div>
      </div>
      <span className="hero-index" aria-hidden="true">SEASON · 2026</span>
    </section>
  );
}