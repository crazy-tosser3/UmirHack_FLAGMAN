import { ico } from "@lib/icon";
import { PageHeader } from "@shared/page-header";
import { LuPlus } from "react-icons/lu";
import { NavLink } from "react-router-dom";
import { OrdersList } from "./OrdersList";

export const OrdersPage = () => (
  <>
    <PageHeader
      title="Заказы"
      actions={
        <NavLink to="/dashboard/orders/new" className="btn btn-primary btn-sm">
          <LuPlus {...ico} />
          Новый заказ
        </NavLink>
      }
    />
    <OrdersList />
  </>
);
