import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  mailFrom,
  orderNotificationAddress,
  transporter,
} from "@/lib/mail";

type OrderProduct = {
  id: number;
  quantity: number;
  name?: string;
  price?: number;
  size?: string;
  color?: string;
};

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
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

function orderHtml(order: {
  id: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  courier: string;
  deliveryType: string;
  total: number;
  products: OrderProduct[];
}) {
  const productRows = order.products
    .map((item) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #eee">
          ${escapeHtml(item.name || `Продукт #${item.id}`)}
          ${item.size ? `<br><small>Размер: ${escapeHtml(item.size)}</small>` : ""}
          ${item.color ? `<br><small>Цвят: ${escapeHtml(item.color)}</small>` : ""}
        </td>
        <td style="padding:10px;border-bottom:1px solid #eee;text-align:center">${item.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">${(Number(item.price || 0) * item.quantity).toFixed(2)} €</td>
      </tr>
    `)
    .join("");

  return `
    <div style="font-family:Arial,sans-serif;color:#222;max-width:640px;margin:auto">
      <h2>ELAYEN — поръчка #${order.id}</h2>
      <p>Здравейте, ${escapeHtml(order.name)}!</p>
      <p>Благодарим Ви за поръчката. Получихме я успешно и ще се свържем с Вас при необходимост.</p>
      <h3>Детайли за поръчката</h3>
      <table style="width:100%;border-collapse:collapse">
        <thead><tr><th align="left">Продукт</th><th>Брой</th><th align="right">Цена</th></tr></thead>
        <tbody>${productRows}</tbody>
      </table>
      <p style="font-size:18px;font-weight:bold;text-align:right">Общо: ${order.total.toFixed(2)} €</p>
      <h3>Доставка</h3>
      <p>
        Получател: ${escapeHtml(order.name)}<br>
        Телефон: ${escapeHtml(order.phone)}<br>
        Град: ${escapeHtml(order.city)}<br>
        Адрес/офис: ${escapeHtml(order.address)}<br>
        Куриер: ${escapeHtml(order.courier)}<br>
        Начин: ${escapeHtml(order.deliveryType)}
      </p>
      <p style="color:#777;font-size:12px">Това е автоматично потвърждение за приета поръчка. Плащането е с наложен платеж.</p>
    </div>
  `;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const products = body.products as OrderProduct[];

    if (
      !Array.isArray(products) ||
      products.length === 0 ||
      !body.name ||
      !body.email ||
      !body.phone ||
      !body.city ||
      !body.address ||
      !Number.isFinite(Number(body.total))
    ) {
      return NextResponse.json(
        { success: false, error: "Моля, попълнете всички задължителни данни." },
        { status: 400 }
      );
    }

    for (const item of products) {
      if (
        !Number.isInteger(Number(item.id)) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1
      ) {
        return NextResponse.json(
          { success: false, error: "Невалидни данни за продукт." },
          { status: 400 }
        );
      }
    }

    const transactionResult = await prisma.$transaction(async (tx) => {
      const confirmedProducts: OrderProduct[] = [];
      let calculatedTotal = 0;

      for (const item of products) {
        const product = await tx.product.findUnique({
          where: { id: Number(item.id) },
        });

        if (!product || product.stock < Number(item.quantity)) {
          throw new Error(
            product
              ? `Няма достатъчна наличност за ${product.name}`
              : "Продуктът вече не е наличен."
          );
        }

        const stockUpdate = await tx.product.updateMany({
          where: {
            id: product.id,
            stock: { gte: Number(item.quantity) },
          },
          data: { stock: { decrement: Number(item.quantity) } },
        });

        if (stockUpdate.count !== 1) {
          throw new Error(`Няма достатъчна наличност за ${product.name}`);
        }

        confirmedProducts.push({
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: Number(item.quantity),
          size: item.size,
          color: item.color,
        });
        calculatedTotal += product.price * Number(item.quantity);
      }

      const order = await tx.order.create({
        data: {
          name: String(body.name).trim(),
          email: String(body.email).trim(),
          phone: String(body.phone).trim(),
          city: String(body.city).trim(),
          address: String(body.address).trim(),
          courier: String(body.courier || ""),
          deliveryType: String(body.deliveryType || ""),
          products: JSON.stringify(confirmedProducts),
          total: Number(calculatedTotal.toFixed(2)),
        },
      });

      return { order, products: confirmedProducts };
    });

    const { order } = transactionResult;
    const confirmedProducts = transactionResult.products;

    const emailOrder = {
      id: order.id,
      name: order.name,
      email: order.email,
      phone: order.phone,
      city: order.city,
      address: order.address,
      courier: order.courier,
      deliveryType: order.deliveryType,
      total: order.total,
      products: confirmedProducts,
    };


    let notificationSent = false;
    let confirmationSent = false;

    try {
      await transporter.sendMail({
        from: mailFrom,
        to: orderNotificationAddress,
        subject: `Нова поръчка #${order.id} от ELAYEN`,
        html: orderHtml(emailOrder),
      });
      notificationSent = true;
      console.info(`Order notification email sent for order #${order.id}`);
    } catch (emailError) {
      console.error(`Order notification email failed for order #${order.id}:`, emailError);
    }

    try {
      await transporter.sendMail({
        from: mailFrom,
        to: order.email,
        subject: `Потвърждение на поръчка #${order.id} — ELAYEN`,
        html: orderHtml(emailOrder),
      });
      confirmationSent = true;
      console.info(`Customer confirmation email sent for order #${order.id}`);
    } catch (emailError) {
      console.error(`Customer confirmation email failed for order #${order.id}:`, emailError);
    }

    return NextResponse.json({
      success: true,
      order: { id: order.id },
      emails: {
        notificationSent,
        confirmationSent,
      },
    });
  } catch (error) {
    console.error("ORDER ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Възникна грешка при записване на поръчката.",
      },
      { status: 500 }
    );
  }
}
