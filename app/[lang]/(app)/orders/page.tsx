import { OrdersPage } from "@/components/orders/orders-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/orders">) {
  const { dict, lang } = await loadPage(params);
  return (
    <OrdersPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        files: dict.files,
        chat: dict.chat,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        flights: dict.flights,
        shipments: dict.shipments,
        status: dict.status,
        payment: dict.payment,
        money: dict.money,
        goods: dict.goods,
        tickets: dict.tickets,
        travelers: dict.travelers,
        customers: dict.customers,
        categories: dict.categories,
        stock: dict.stock,
        orders: dict.orders,
      }}
    />
  );
}
