import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <Link href="/" className="footer-brand">ELAYEN</Link>
          <p className="mt-5 max-w-xs text-sm leading-7 text-[#777168]">
            Модерна естетика. Изчистени линии. Подбрани модели с характер.
          </p>
        </div>

        <div>
          <h4 className="footer-heading">Пазаруване</h4>
          <div className="footer-links">
            <Link className="footer-link" href="/products?category=Дамски">Дамски</Link>
            <Link className="footer-link" href="/products?category=Мъжки">Мъжки</Link>
            <Link className="footer-link" href="/products?category=Аксесоари">Аксесоари</Link>
            <Link className="footer-link" href="/products">Всички продукти</Link>
          </div>
        </div>

        <div>
          <h4 className="footer-heading">Информация</h4>
          <div className="footer-links">
            <Link className="footer-link" href="/about">За нас</Link>
            <Link className="footer-link" href="/contact">Контакти</Link>
            <Link className="footer-link" href="/delivery">Доставка</Link>
            <Link className="footer-link" href="/returns">Връщане</Link>
          </div>
        </div>

        <div>
          <h4 className="footer-heading">Свържи се с нас</h4>
          <div className="footer-links">
            <a className="footer-link" href="mailto:office@elayen.eu">office@elayen.eu</a>
            <a className="footer-link" href="tel:+359896112213">+359 896 11 22 13</a>
            <a className="footer-link" href="https://www.instagram.com/elyaen9/" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a className="footer-link" href="https://www.facebook.com/profile.php?id=100056484817103&locale=bg_BG" target="_blank" rel="noopener noreferrer">Facebook</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">© 2026 ELAYEN. Всички права запазени.</div>
    </footer>
  );
}