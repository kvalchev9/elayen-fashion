import { prisma } from "@/lib/prisma";
import AdminNavigation from "@/components/AdminNavigation";
import DeleteCustomerButton from "@/components/DeleteCustomerButton";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
  });

  return (
    <main className="admin-shell">
      <div className="admin-heading">
        <div>
          <p className="admin-eyebrow">ELAYEN · Клиентска база</p>
          <h1 className="admin-title">Клиенти</h1>
          <p className="mt-2 text-sm text-[#777168]">Регистрирани профили и управление на достъпа.</p>
        </div>
      </div>

      <AdminNavigation />

      <section className="admin-stats" aria-label="Общ брой клиенти">
        <div className="admin-stat">
          <p className="admin-stat-label">Регистрирани клиенти</p>
          <p className="admin-stat-value">{customers.length}</p>
        </div>
      </section>

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <p className="admin-eyebrow">Клиентска база</p>
          <h2 className="admin-section-title !mt-0 !mb-0">Всички клиенти</h2>
        </div>
        <span className="text-xs text-[#8a847a]">{customers.length} профила</span>
      </div>

      {customers.length === 0 ? (
        <div className="admin-order-card mt-5 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1ece4] text-[#8b7864]">—</div>
          <h3 className="font-semibold text-[#302d27]">Все още няма регистрирани клиенти</h3>
          <p className="mt-1 text-sm text-[#827c72]">Новите регистрации ще се показват тук.</p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {customers.map((customer) => (
            <article key={customer.id} className="admin-order-card flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-lg font-semibold text-[#282620]">{customer.name}</h3>
                  <span className="rounded-full border border-[#e5ded3] bg-[#f7f4ef] px-3 py-1 text-xs text-[#766f65]">
                    {customer._count.orders} {customer._count.orders === 1 ? "поръчка" : "поръчки"}
                  </span>
                </div>
                <p className="mt-1 break-all text-sm text-[#625d55]">{customer.email}</p>
                <p className="mt-2 text-xs text-[#91897e]">
                  Регистриран на {new Intl.DateTimeFormat("bg-BG", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Sofia" }).format(customer.createdAt)}
                </p>
              </div>
              <DeleteCustomerButton id={customer.id} name={customer.name} />
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
