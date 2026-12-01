type Props = { description: string | null };

export default function ProductDescription({ description }: Props) {
  const normalizedDescription = description?.trim() ?? "";

  if (!normalizedDescription) return null;

  const parts = normalizedDescription
    .split("•")
    .map((part) => part.trim())
    .filter(Boolean);

  const first = parts.shift() ?? "";
  const introParts = first.split(/Акценти\s*:/i);
  const intro = introParts[0].trim();
  const firstDetail = introParts[1]?.trim();
  const details = [firstDetail, ...parts].filter(
    (part): part is string => Boolean(part)
  );

  return (
    <section className="product-description" aria-label="Описание на продукта">
      <div className="product-description-heading">
        <span className="product-description-eyebrow">ELAYEN EDIT</span>
        <h2>За модела</h2>
      </div>

      {intro && <p className="product-description-intro">{intro}</p>}

      {details.length > 0 && (
        <div className="product-description-details">
          <h3>Детайли</h3>
          <ul>
            {details.map((detail, index) => (
              <li key={index}>
                <span className="product-description-check" aria-hidden="true">✦</span>
                <span>{detail.replace(/[✨💜🤍🖤]+$/u, "").trim()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
