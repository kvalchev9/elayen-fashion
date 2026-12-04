import { prisma } from "@/lib/prisma";
import Image from "next/image";
import Link from "next/link";
import OrderStatus from "@/components/OrderStatus";
import DeleteOrder from "@/components/DeleteOrder";
import AdminNavigation from "@/components/AdminNavigation";
import OrdersFilter from "@/components/OrdersFilter";
import MarkOrdersRead from "@/components/MarkOrdersRead";
import { getAnalyticsSummary } from "@/lib/analytics";

type Props = {
  searchParams: Promise<{ status?: string }>;
};

function getStatusStyle(status: string) {
  switch (status) {
    case "Нова": return "border border-[#c8d8e7] bg-[#edf4f9] text-[#42627c]";
    case "Обработва се": return "border border-[#e8d8b8] bg-[#faf3e4] text-[#856b35]";
    case "Изпратена": return "border border-[#d9cce8] bg-[#f2edf8] text-[#71558f]";
    case "Завършена": return "border border-[#c9ddcf] bg-[#edf5ef] text-[#4c7557]";
    default: return "border border-[#e5d6d1] bg-[#f8efec] text-[#8b5a4d]";
  }
}

export default async function OrdersPage({ searchParams }: Props) {
  const { status } = await searchParams;
  const analytics = await getAnalyticsSummary();
  const maxPageViews = Math.max(1, ...analytics.topPages.map((item) => item.views));

  const orders = await prisma.order.findMany({
    where: {
      status: { not: "Отказана" },
      ...(status && { status }),
    },
    orderBy: { createdAt: "desc" },
  });

  const orderedProductIds = Array.from(new Set(orders.flatMap((order) => {
    try {
      return (JSON.parse(order.products) as Array<{ id: number }>).map((product) => product.id).filter(Number.isSafeInteger);
    } catch {
      return [];
    }
  })));
  const catalogProducts = await prisma.product.findMany({
    where: { id: { in: orderedProductIds } },
    select: { id: true, image: true },
  });
  const productImageById = new Map(catalogProducts.map((product) => [product.id, product.image]));

  const allOrders = await prisma.order.findMany();
  const activeOrders = allOrders.filter((order) => order.status !== "Отказана");
  const totalOrders = activeOrders.length;
  const newOrders = allOrders.filter((order) => order.status === "Нова").length;
  const processingOrders = allOrders.filter((order) => order.status === "Обработва се").length;
  const sentOrders = allOrders.filter((order) => order.status === "Изпратена").length;
  const completedOrders = allOrders.filter((order) => order.status === "Завършена").length;
  const totalRevenue = activeOrders.reduce((sum, order) => sum + order.total, 0);

  const stats = [
    { label: "Общо поръчки", value: String(totalOrders) },
    { label: "Нови поръчки", value: String(newOrders) },
    { label: "Общ оборот", value: `${totalRevenue.toFixed(2)} €` },
    { label: "Обработват се", value: String(processingOrders) },
    { label: "Изпратени", value: String(sentOrders) },
    { label: "Завършени", value: String(completedOrders) },
  ];

  return (
    <main className="admin-shell">
      <MarkOrdersRead />
      <div className="admin-heading">
        <div>
          <p className="admin-eyebrow">ELAYEN · Управление</p>
          <h1 className="admin-title">Администрация</h1>
          <p className="mt-2 text-sm text-[#777168]">Преглед и обработка на клиентските поръчки.</p>
        </div>
      </div>

      <AdminNavigation />

      <section className="admin-stats" aria-label="Обобщение на поръчките">
        {stats.map((stat) => (
          <div className="admin-stat" key={stat.label}>
            <p className="admin-stat-label">{stat.label}</p>
            <p className="admin-stat-value">{stat.value}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 rounded-2xl border border-[#e7e0d5] bg-white p-5 md:p-7" aria-label="Статистика на посещенията">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="admin-eyebrow">Статистика · ELAYEN</p>
            <h2 className="admin-section-title !mt-1 !mb-0">Посещения на сайта</h2>
            <p className="mt-1 text-xs text-[#8a847a]">Уникални браузъри и зареждания на страници. Данните са за последните 24 часа и 30 дни.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#edf5ef] px-3 py-1.5 text-xs font-semibold text-[#4c7557]">
            <span className="h-2 w-2 rounded-full bg-[#5b9b69]" />
            Активни последните 5 минути
          </span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Посетители · 24 часа", value: analytics.visitorsDay.toLocaleString("bg-BG") },
            { label: "Преглеждания · 24 часа", value: analytics.viewsDay.toLocaleString("bg-BG") },
            { label: "Уникални · 30 дни", value: analytics.visitorsMonth.toLocaleString("bg-BG") },
            { label: "В момента активни", value: analytics.online.toLocaleString("bg-BG") },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-[#eee8de] bg-[#faf9f6] p-4">
              <p className="text-xs font-medium text-[#81796e]">{item.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-[#282620]">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-7">
          <h3 className="text-sm font-semibold text-[#302d27]">Най-посещавани страници · 30 дни</h3>
          {analytics.topPages.length === 0 ? (
            <p className="mt-3 text-sm text-[#827c72]">Все още няма събрани данни. Посещенията ще се появят тук след първите отваряния на сайта.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {analytics.topPages.map((item) => (
                <div key={item.path}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-[#555149]">{item.path}</span>
                    <span className="shrink-0 text-[#81796e]">{item.views.toLocaleString("bg-BG")}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#eee8de]">
                    <div className="h-full rounded-full bg-[#8b7864]" style={{ width: `${Math.max(3, (item.views / maxPageViews) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <p className="mt-5 border-t border-[#eee8de] pt-4 text-[11px] leading-5 text-[#91897e]">
          Статистиката използва случаен идентификатор в first-party cookie. Не се записват IP адреси, имена или имейли. Един и същ браузър се брои като един посетител.
        </p>
      </section>

      <OrdersFilter />

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <p className="admin-eyebrow">Последна активност</p>
          <h2 className="admin-section-title !mt-0 !mb-0">Поръчки</h2>
        </div>
        <span className="text-xs text-[#8a847a]">{orders.length} резултата</span>
      </div>

      {orders.length === 0 ? (
        <div className="admin-order-card mt-5 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1ece4] text-[#8b7864]">—</div>
          <h3 className="font-semibold text-[#302d27]">Все още няма поръчки</h3>
          <p className="mt-1 text-sm text-[#827c72]">Когато клиент направи поръчка, тя ще се появи тук.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const products = JSON.parse(order.products) as Array<{
              id: number;
              name: string;
              quantity: number;
              size?: string;
              color?: string;
              image?: string;
            }>;

            return (
              <article key={order.id} className="admin-order-card">
                <div className="flex flex-col gap-4 border-b border-[#ebe6dd] pb-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#9a8975]">Поръчка #{order.id}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <h3 className="text-xl font-semibold text-[#282620]">{order.name}</h3>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(order.status)}`}>{order.status}</span>
                    </div>
                  </div>
                  <OrderStatus id={order.id} currentStatus={order.status} />
                </div>

                <div className="grid gap-6 py-5 md:grid-cols-2">
                  <div className="space-y-3 text-sm text-[#555149]">
                    <p><span className="font-semibold text-[#302d27]">Email:</span> {order.email}</p>
                    <p><span className="font-semibold text-[#302d27]">Телефон:</span> {order.phone}</p>
                    <p><span className="font-semibold text-[#302d27]">Адрес:</span> {order.city}, {order.address}</p>
                    <p><span className="font-semibold text-[#302d27]">Куриер:</span> {order.courier || "Няма избран"}</p>
                    <p><span className="font-semibold text-[#302d27]">Доставка:</span> {order.deliveryType || "Няма избрана"}</p>
                  </div>
                  <div className="md:text-right">
                    <p className="text-xs uppercase tracking-[.14em] text-[#91897e]">Стойност на поръчката</p>
                    <p className="mt-1 text-3xl font-semibold tracking-tight text-[#282620]">{order.total.toFixed(2)} €</p>
                  </div>
                </div>

                <div className="border-t border-[#ebe6dd] pt-5">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[.14em] text-[#81796e]">Продукти в поръчката</p>
                  <div className="admin-order-products">
                    {products.map((product, index) => (
                      <div key={`${product.id}-${index}`} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5ded3] py-3 last:border-0 last:pb-0 first:pt-0">
                        <div className="flex min-w-0 items-center gap-4">
                          <Link href={`/products/${product.id}`} target="_blank" rel="noreferrer" aria-label={`Отвори продукт: ${product.name}`} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md border border-[#e5ded3] bg-[#eeeae3]">
                            {(product.image || productImageById.get(product.id)) ? (
                              <Image src={product.image || productImageById.get(product.id)!} alt={product.name} fill sizes="80px" unoptimized className="object-cover" />
                            ) : (
                              <span className="flex h-full items-center justify-center px-1 text-center text-[9px] text-[#81796e]">Няма снимка</span>
                            )}
                          </Link>
                          <div className="min-w-0">
                            <Link href={`/products/${product.id}`} target="_blank" rel="noreferrer" className="font-semibold text-[#282620] underline-offset-4 hover:underline">{product.name}</Link>
                          <p className="mt-1 text-xs text-[#777168]">
                            {product.size ? `Размер: ${product.size}` : ""}
                            {product.size && product.color ? " · " : ""}
                            {product.color ? `Цвят: ${product.color}` : ""}
                          </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-semibold">× {product.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <DeleteOrder id={order.id} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}