import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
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

        const productLines = JSON.parse(order.products) as Array<{
          name: string; quantity: number; size: string; color: string; price: number;
        }>;
        const productHtml = productLines.map((item) => {
          const variant = [
            item.size && "Размер: " + escapeHtml(item.size),
            item.color && "Цвят: " + escapeHtml(item.color),
          ].filter(Boolean).join(" · ");
          return "<li>" + escapeHtml(item.name) + " × " + item.quantity +
            " — " + (item.price * item.quantity).toFixed(2) + " €" +
            (variant ? "<br>" + variant : "") + "</li>";
        }).join("");

        const details = [
          "<p><b>Клиент:</b> " + escapeHtml(order.name) + "</p>",
          "<p><b>Телефон:</b> " + escapeHtml(order.phone) + "</p>",
          "<p><b>Email:</b> " + escapeHtml(order.email || "-") + "</p>",
          "<p><b>Град:</b> " + escapeHtml(order.city) + "</p>",
          "<p><b>Адрес:</b> " + escapeHtml(order.address) + "</p>",
          "<p><b>Куриер:</b> " + escapeHtml(order.courier) + " · " + escapeHtml(order.deliveryType) + "</p>",
          "<h3>Продукти</h3><ul>" + productHtml + "</ul>",
          "<h3>Общо: " + order.total.toFixed(2) + " €</h3>",
        ].join("");

        const messages = [
          transporter.sendMail({
            from: { name: "ELAYEN", address: ORDER_FROM_EMAIL },
            to: ORDER_NOTIFICATION_EMAIL,
            replyTo: SUPPORT_EMAIL,
            subject: "Нова поръчка от ELAYEN #" + order.id,
            html: "<h2>Нова поръчка #" + order.id + "</h2>" + details,
          }),
        ];

        if (order.email) {
          messages.push(transporter.sendMail({
            from: { name: "ELAYEN", address: ORDER_FROM_EMAIL },
            to: order.email,
            replyTo: SUPPORT_EMAIL,
            subject: "Потвърждение на поръчка от ELAYEN #" + order.id,
            html: "<h2>Благодарим за поръчката!</h2><p>Поръчка №" + order.id +
              " е приета успешно.</p>" + details,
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
