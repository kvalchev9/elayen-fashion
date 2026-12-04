import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { recordAnalyticsEvent } from "@/lib/analytics";
import { ORDER_FROM_EMAIL, ORDER_NOTIFICATION_EMAIL, SUPPORT_EMAIL, mailConfigStatus, transporter } from "@/lib/mail";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

type EmailProduct = {
  id: number;
  name: string;
  image: string;
  quantity: number;
  size: string;
  color: string;
  price: number;
};

function renderOrderEmail({
  orderId,
  customerName,
  customerEmail,
  phone,
  city,
  address,
  courier,
  deliveryType,
  products,
  total,
  isCustomer,
}: {
  orderId: number;
  customerName: string;
  customerEmail: string;
  phone: string;
  city: string;
  address: string;
  courier: string;
  deliveryType: string;
  products: EmailProduct[];
  total: number;
  isCustomer: boolean;
}) {
  const productRows = products.map((item) => {
    const variants = [
      item.size ? "Размер: " + escapeHtml(item.size) : "",
      item.color ? "Цвят: " + escapeHtml(item.color) : "",
    ].filter(Boolean).join(" &nbsp;·&nbsp; ");

    const productUrl = `https://elayen.eu/products/${item.id}`;
    const imageUrl = item.image.startsWith("https://") || item.image.startsWith("http://") ? item.image : "";
    const productLink = escapeHtml(productUrl);

    return `
      <tr>
        <td style="padding:16px 10px 16px 0;border-bottom:1px solid #eee9e2;width:104px;">
          <a href="${productLink}" target="_blank" style="text-decoration:none;">
            ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.name)}" width="88" style="display:block;width:88px;height:112px;object-fit:cover;border:0;background:#f5f3ef;" />` : ""}
          </a>
        </td>
        <td valign="top" style="padding:16px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;">
          <div style="font-size:14px;font-weight:600;color:#242321;line-height:21px;">
            <a href="${productLink}" target="_blank" style="color:#242321;text-decoration:underline;">${escapeHtml(item.name)}</a>
          </div>
          <div style="font-size:12px;line-height:20px;color:#77736d;margin-top:5px;">${variants}</div>
          <div style="font-size:12px;color:#77736d;margin-top:4px;">Количество: ${item.quantity}</div>
          <a href="${productLink}" target="_blank" style="display:inline-block;margin-top:8px;font-size:11px;color:#75634d;text-decoration:underline;">Виж продукта</a>
        </td>
        <td align="right" valign="top" style="padding:16px 0 16px 8px;border-bottom:1px solid #eee9e2;white-space:nowrap;font-family:Arial,sans-serif;font-size:14px;font-weight:600;color:#242321;">
          ${(item.price * item.quantity).toFixed(2)} €
        </td>
      </tr>`;
  }).join("");

  const greeting = isCustomer
    ? "Здравейте, " + escapeHtml(customerName) + "!"
    : "Получена е нова поръчка от онлайн магазина.";
  const headline = isCustomer ? "Благодарим Ви за поръчката!" : "Нова поръчка";
  const intro = isCustomer
    ? "Поръчката Ви е приета успешно и вече е регистрирана в системата ни. По-долу ще откриете обобщение на избраните артикули и данните за доставка."
    : "В системата е регистрирана нова клиентска поръчка. Детайлите са представени по-долу.";
  const footerNote = isCustomer
    ? "Ще се свържем с Вас при необходимост от уточнение. Благодарим, че избрахте ELAYEN."
    : "Това е автоматично известие за нова поръчка от ELAYEN.";

  return `<!doctype html>
<html lang="bg">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${headline} · ELAYEN</title>
</head>
<body style="margin:0;padding:0;background:#f5f3ef;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Поръчка №${orderId} · ELAYEN</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f3ef;">
    <tr>
      <td align="center" style="padding:36px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:100%;max-width:600px;background:#ffffff;">
          <tr>
            <td align="center" style="padding:34px 28px 27px;border-bottom:1px solid #eee9e2;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:31px;line-height:36px;letter-spacing:7px;font-weight:600;color:#20201e;">ELAYEN</div>
              <div style="font-family:Arial,sans-serif;font-size:9px;letter-spacing:3px;color:#89847c;margin-top:8px;">CONTEMPORARY STYLE</div>
            </td>
          </tr>
          <tr>
            <td style="padding:38px 38px 14px;font-family:Arial,sans-serif;color:#292824;">
              <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#9a8b76;margin-bottom:14px;">${isCustomer ? "ПОТВЪРЖДЕНИЕ НА ПОРЪЧКА" : "ИЗВЕСТИЕ ЗА НОВА ПОРЪЧКА"}</div>
              <h1 style="margin:0 0 15px;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:35px;font-weight:400;color:#242321;">${headline}</h1>
              <p style="margin:0 0 12px;font-size:14px;line-height:23px;color:#55514b;">${greeting}</p>
              <p style="margin:0;font-size:14px;line-height:23px;color:#6d6861;">${intro}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 38px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f7f5f1;">
                <tr>
                  <td style="padding:17px 20px;">
                    <div style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:1.5px;color:#8b8378;text-transform:uppercase;">НОМЕР НА ПОРЪЧКА</div>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:25px;color:#242321;margin-top:5px;">#${orderId}</div>
                  </td>
                  <td align="right" style="padding:17px 20px;">
                    <div style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:1.5px;color:#8b8378;text-transform:uppercase;">СТАТУС</div>
                    <div style="font-family:Arial,sans-serif;font-size:13px;font-weight:600;color:#53634d;margin-top:9px;">Приета</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:27px 38px 0;">
              <h2 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:400;color:#242321;">Вашата поръчка</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${productRows}
                <tr>
                  <td colspan="2" style="padding:20px 0 8px;font-family:Arial,sans-serif;font-size:14px;font-weight:600;color:#242321;">Обща сума</td>
                  <td align="right" style="padding:20px 0 8px;font-family:Arial,sans-serif;font-size:19px;font-weight:700;color:#242321;white-space:nowrap;">${total.toFixed(2)} €</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:27px 38px 0;">
              <h2 style="margin:0 0 15px;font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:400;color:#242321;">Данни за доставка</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #eee9e2;">
                <tr><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:12px;color:#89847c;width:36%;">Получател</td><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:13px;color:#34322e;">${escapeHtml(customerName)}</td></tr>
                <tr><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:12px;color:#89847c;">Телефон</td><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:13px;color:#34322e;">${escapeHtml(phone)}</td></tr>
                ${customerEmail ? `<tr><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:12px;color:#89847c;">Имейл</td><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:13px;color:#34322e;word-break:break-word;">${escapeHtml(customerEmail)}</td></tr>` : ""}
                <tr><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:12px;color:#89847c;">Град</td><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:13px;color:#34322e;">${escapeHtml(city)}</td></tr>
                <tr><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:12px;color:#89847c;">Адрес / офис</td><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:13px;color:#34322e;">${escapeHtml(address)}</td></tr>
                <tr><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:12px;color:#89847c;">Доставка</td><td style="padding:11px 0;border-bottom:1px solid #eee9e2;font-family:Arial,sans-serif;font-size:13px;color:#34322e;">${escapeHtml(courier)} · ${escapeHtml(deliveryType)}</td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 38px 34px;font-family:Arial,sans-serif;">
              <p style="margin:0;font-size:13px;line-height:22px;color:#6d6861;">${footerNote}</p>
              <p style="margin:17px 0 0;font-size:13px;color:#34322e;">С уважение,<br><strong>Екипът на ELAYEN</strong></p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:23px 25px;background:#242321;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:17px;letter-spacing:4px;color:#ffffff;">ELAYEN</div>
              <div style="font-family:Arial,sans-serif;font-size:10px;line-height:18px;color:#c9c4bb;margin-top:9px;">Стилът е в детайлите.</div>
              <div style="font-family:Arial,sans-serif;font-size:10px;color:#a9a39a;margin-top:8px;">Това е автоматично съобщение. Моля, не отговаряйте директно на този имейл.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;

    const name = text(body.name);
    const email = text(body.email);
    const phone = text(body.phone);
    const city = text(body.city);
    const address = text(body.address);
    const courier = text(body.courier);
    const deliveryType = text(body.deliveryType);
    const inputLines = body.products;

    if (
      name.length < 2 || name.length > 120 ||
      phone.length < 5 || phone.length > 40 ||
      city.length < 2 || city.length > 100 ||
      address.length < 2 || address.length > 500 ||
      (email !== "" && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
      !["Еконт", "Speedy"].includes(courier) ||
      !["Офис", "Адрес"].includes(deliveryType) ||
      !Array.isArray(inputLines) || inputLines.length < 1 || inputLines.length > 50
    ) {
      return NextResponse.json(
        { success: false, error: "Провери данните за доставка и продуктите в количката" },
        { status: 400 },
      );
    }

    const requested: Array<{ id: number; quantity: number; size: string; color: string }> = [];
    for (const rawLine of inputLines) {
      if (typeof rawLine !== "object" || rawLine === null) {
        return NextResponse.json({ success: false, error: "Невалиден продукт в количката" }, { status: 400 });
      }

      const line = rawLine as Record<string, unknown>;
      const id = Number(line.id);
      const quantity = Number(line.quantity);
      const size = text(line.size);
      const color = text(line.color);

      if (
        !Number.isSafeInteger(id) || id <= 0 ||
        !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 50 ||
        size.length > 40 || color.length > 60
      ) {
        return NextResponse.json({ success: false, error: "Невалиден продукт или количество" }, { status: 400 });
      }

      requested.push({ id, quantity, size, color });
    }

    const order = await prisma.$transaction(async (tx) => {
      const ids = [...new Set(requested.map((line) => line.id))];
      const products = await tx.product.findMany({ where: { id: { in: ids } } });
      const byId = new Map(products.map((product) => [product.id, product]));

      const totalsByProduct = new Map<number, number>();
      const normalizedLines = requested.map((line) => {
        const product = byId.get(line.id);
        if (!product) throw new Error("PRODUCT_NOT_FOUND");

        const sizes = product.sizes.split(",").map((value) => value.trim()).filter(Boolean);
        const colors = product.colors.split(",").map((value) => value.trim()).filter(Boolean);

        if ((sizes.length > 0 && !sizes.includes(line.size)) ||
            (colors.length > 0 && !colors.includes(line.color))) {
          throw new Error("INVALID_VARIANT");
        }

        totalsByProduct.set(line.id, (totalsByProduct.get(line.id) ?? 0) + line.quantity);

        return {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          size: line.size,
          color: line.color,
          quantity: line.quantity,
        };
      });

      for (const [productId, quantity] of totalsByProduct) {
        const update = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (update.count !== 1) throw new Error("INSUFFICIENT_STOCK");
      }

      const totalCents = normalizedLines.reduce(
        (sum, line) => sum + Math.round(line.price * 100) * line.quantity,
        0,
      );

      return tx.order.create({
        data: {
          name,
          email,
          phone,
          city,
          address,
          courier,
          deliveryType,
          products: JSON.stringify(normalizedLines),
          total: totalCents / 100,
        },
      });
    });

    try {
      const visitorId = (await cookies()).get("elayen_visitor")?.value;
      if (visitorId && /^[0-9a-f-]{36}$/i.test(visitorId)) {
        await recordAnalyticsEvent({ visitorId, path: "/checkout", eventType: "purchase" });
      }
    } catch (analyticsError) {
      console.error("ANALYTICS_PURCHASE_ERROR", analyticsError);
    }

    // Email delivery runs after the HTTP response, so SMTP latency cannot hold checkout open.
    after(async () => {
      console.info("ORDER_EMAIL_CONFIG", mailConfigStatus);
      try {
        if (!mailConfigStatus.effectiveUserPresent || !mailConfigStatus.effectivePassPresent) {
          console.error("ORDER_EMAIL_CONFIG_MISSING_CREDENTIALS", {
            effectiveUserPresent: mailConfigStatus.effectiveUserPresent,
            effectivePassPresent: mailConfigStatus.effectivePassPresent,
            smtpUserPresent: mailConfigStatus.smtpUserPresent,
            smtpPassPresent: mailConfigStatus.smtpPassPresent,
            emailUserFallbackPresent: mailConfigStatus.emailUserFallbackPresent,
            emailPassFallbackPresent: mailConfigStatus.emailPassFallbackPresent,
          });
          return;
        }

        const productLines = JSON.parse(order.products) as EmailProduct[];
        const emailData = {
          orderId: order.id,
          customerName: order.name,
          customerEmail: order.email,
          phone: order.phone,
          city: order.city,
          address: order.address,
          courier: order.courier,
          deliveryType: order.deliveryType,
          products: productLines,
          total: order.total,
        };

        const messages = [
          transporter.sendMail({
            from: { name: "ELAYEN", address: ORDER_FROM_EMAIL },
            to: ORDER_NOTIFICATION_EMAIL,
            replyTo: SUPPORT_EMAIL,
            subject: "Нова поръчка от ELAYEN #" + order.id,
            html: renderOrderEmail({ ...emailData, isCustomer: false }),
          }),
        ];

        if (order.email) {
          messages.push(transporter.sendMail({
            from: { name: "ELAYEN", address: ORDER_FROM_EMAIL },
            to: order.email,
            replyTo: SUPPORT_EMAIL,
            subject: "Потвърждение на поръчка от ELAYEN #" + order.id,
            html: renderOrderEmail({ ...emailData, isCustomer: true }),
          }));
        }

        const results = await Promise.allSettled(messages);
        for (const result of results) {
          if (result.status === "rejected") {
            console.error("ORDER_EMAIL_ERROR", result.reason);
          }
        }
      } catch (mailError) {
        console.error("ORDER_EMAIL_ERROR", mailError);
      }
    });

    return NextResponse.json({
      success: true,
      order: { id: order.id, total: order.total, status: order.status },
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json({ success: false, error: "Продуктът вече не е наличен" }, { status: 400 });
    }
    if (message === "INVALID_VARIANT") {
      return NextResponse.json({ success: false, error: "Избран размер или цвят вече не е наличен" }, { status: 400 });
    }
    if (message === "INSUFFICIENT_STOCK") {
      return NextResponse.json({ success: false, error: "Няма достатъчна наличност за един или повече продукти" }, { status: 409 });
    }

    console.error("ORDER_CREATE_ERROR", error);
    return NextResponse.json({ success: false, error: "Възникна грешка при създаване на поръчката" }, { status: 500 });
  }
}
