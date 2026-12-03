import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero-editorial christmas-hero" aria-labelledby="hero-title">
      <div className="hero-photo" aria-hidden="true" />
      <div className="christmas-tree-decor" aria-hidden="true"><span>🎄</span><span>🎄</span><span>🎄</span></div>
      <div className="hero-copy">
        <span className="hero-kicker">✦ КОЛЕДА С ELAYEN · 2026 ✦</span>
        <h1 id="hero-title" className="hero-title">
          Празниците са
          <br />
          по-красиви със стил.
        </h1>
        <p className="hero-description">
          Време за блясък, топли срещи и малки чудеса. Открий специалната празнична селекция на ELAYEN и избери подарък със стил.
        </p>
        <div className="hero-actions">
          <Link href="/products" className="button-primary christmas-hero-button">
            Открий празничната селекция
          </Link>
          <span className="hero-note">✨ MADE FOR FESTIVE MOMENTS</span>
        </div>
      </div>
      <span className="hero-index" aria-hidden="true">MERRY & BRIGHT · 2026</span>
    </section>
  );
}