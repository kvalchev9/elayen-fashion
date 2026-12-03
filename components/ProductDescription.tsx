type Props = { description: string | null };

function cleanLine(value: string) {
  return value
    .replace(/^[\s•·▪◦✦✨⭐️*_–—-]+/, "")
    .replace(/[✨💜🤍🖤⭐️]+$/u, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isNoise(value: string) {
  return !value || /^[!.,:;|_–—-]+$/.test(value) || /^(?:__)?DETAILS(?:__)?$/i.test(value);
}

export default function ProductDescription({ description }: Props) {
  const source = (description ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .trim();

  if (!source) return null;

  // Decorative stars are separators, not section headings. Only explicit
  // labels start the details list; otherwise the model copy gets split apart.
  const normalized = source
    .replace(/\s*(?:ДЕТАЙЛИ НА ПРОДУКТА|ДЕТАЙЛИ|АКЦЕНТИ)\s*:?\s*/giu, "\n__DETAILS__\n")
    .replace(/\s*(?:__)?DETAILS(?:__)?\s*/giu, "\n__DETAILS__\n")
    .replace(/\s*[•✨⭐️]\s*/gu, "\n");

  const lines = normalized.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const markerIndex = lines.findIndex((line) => line === "__DETAILS__");
  const contentLines = markerIndex >= 0 ? lines.slice(0, markerIndex) : lines;
  const detailLines = markerIndex >= 0 ? lines.slice(markerIndex + 1) : [];

  const firstLine = contentLines[0] ?? "";
  const intro = cleanLine(firstLine.replace(/^(?:За модела|Описание)\s*:?\s*/i, ""));
  const paragraphs = contentLines.slice(1).map(cleanLine).filter((line) => !isNoise(line));
  const parsedDetails = detailLines
    .flatMap((line) => line.split(/\s+[–—]\s+|\s*;\s*/))
    .map(cleanLine)
    .filter((line) => !isNoise(line));
  // Some older product records put the long model copy after a legacy
  // DETAILS__ marker. Render sentence-length copy as prose, not as a bullet.
  const detailParagraphs = parsedDetails.filter((line) => line.length > 100);
  paragraphs.push(...detailParagraphs);
  const details = parsedDetails.filter((line) => line.length <= 100);

  const legacyParts = intro.split(/Акценти\s*:/i);
  const finalIntro = cleanLine(legacyParts[0]);
  if (legacyParts[1]) {
    details.unshift(
      ...legacyParts[1]
        .split(/\s*[•;]\s*|\s+[–—]\s+/)
        .map(cleanLine)
        .filter((line) => !isNoise(line)),
    );
  }

  if (!finalIntro && paragraphs.length === 0 && details.length === 0) return null;

  return (
    <section className="product-description" aria-label="Описание на продукта">
      <div className="product-description-heading"><h2>За модела</h2></div>
      {finalIntro && <p className="product-description-intro">{finalIntro}</p>}
      {paragraphs.length > 0 && (
        <div className="product-description-copy">
          {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
      )}
      {details.length > 0 && (
        <div className="product-description-details">
          <h3>Детайли</h3>
          <ul>
            {details.map((detail, index) => (
              <li key={index}>
                <span className="product-description-check" aria-hidden="true">✦</span>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
