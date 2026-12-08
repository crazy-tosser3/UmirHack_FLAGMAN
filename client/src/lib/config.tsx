import { DashboardPage } from "@pages/dashboard";
import { AnalyticsPage } from "@pages/dashboard/subpages/analytics";
import { NotFoundPage } from "@pages/not-found";
import { ProfilePage } from "@pages/profile";
import type { IconType } from "react-icons";
import {
  LuBookOpen,
  LuCalendarDays,
  LuChartColumn,
  LuClipboardList,
  LuKeyRound,
  LuPackagePlus,
  LuReceipt,
  LuShieldCheck,
  LuShoppingCart,
  LuTruck,
  LuUsers,
  LuUtensilsCrossed,
  LuWarehouse,
} from "react-icons/lu";
import { Route } from "react-router-dom";
import type { UserRole } from "./types";
import { DishesTable } from "@widgets/dishes-table";
import { StockTable } from "@widgets/stock-table";
import { OrdersPage } from "@pages/dashboard/subpages/orders";
import { AdminPage } from "@pages/dashboard/subpages/admin";
import { CreateOrderPage } from "@pages/dashboard/subpages/create-order";
import { DeliveriesPage } from "@pages/dashboard/subpages/deliveries";
import { CreateDeliveryPage } from "@pages/dashboard/subpages/create-delivery";
import { SupplyPlansStaffPage } from "@pages/dashboard/subpages/supply-plans";
import { PageTitle } from "@shared/page-title";
import { CalendarPage } from "@pages/calendar";
import { ApiKeysPage, CreatePlanPage, SupplierDocsPage, SupplierPlansPage } from "@pages/dashboard/subpages/supplier";
import { DashboardIndex } from "@pages/dashboard/ui/DashboardIndex";
import { TeamPage } from "@pages/dashboard/subpages/team";

interface Page {
  path: string;
  nested?: React.ReactNode;
  element: React.ReactNode;
}

interface DashboardLink {
  role: UserRole[];
  path: string;
  element: React.ReactNode;
  title: string;
}

interface Nav {
  title: string;
  ico: IconType;
  path: string;
  saasOnly?: boolean;
  selfHostedOnly?: boolean;
}

interface Navs {
  categoryName: string;
  role: UserRole[];
  navs: Nav[];
}

export const dashboardNavigation: DashboardLink[] = [
  { role: ["employee", "manager", "admin"], path: "dishes", element: <DishesTable />, title: "Блюда" },
  { role: ["manager", "admin"], path: "stock", element: <StockTable />, title: "Остатки" },
  { role: ["manager", "admin"], path: "analytics", element: <AnalyticsPage />, title: "Аналитика" },
  { role: ["employee", "manager", "admin"], path: "orders/new", element: <CreateOrderPage />, title: "Новый заказ" },
  { role: ["manager", "admin"], path: "orders", element: <OrdersPage />, title: "Заказы" },
  { role: ["manager", "admin"], path: "deliveries/new", element: <CreateDeliveryPage />, title: "Новая поставка" },
  { role: ["manager", "admin"], path: "deliveries", element: <DeliveriesPage />, title: "Поставки" },
  { role: ["manager", "admin"], path: "supply-plans", element: <SupplyPlansStaffPage />, title: "Заявки поставщиков" },
  { role: ["admin"], path: "team", element: <TeamPage />, title: "Сотрудники" },
  { role: ["admin"], path: "admin", element: <AdminPage />, title: "Пользователи" },
  { role: ["supplier"], path: "supplier/plans", element: <SupplierPlansPage />, title: "Мои заявки" },
  { role: ["supplier"], path: "supplier/plans/new", element: <CreatePlanPage />, title: "Новая заявка" },
  { role: ["supplier"], path: "supplier/api-keys", element: <ApiKeysPage />, title: "API-ключи" },
  { role: ["supplier"], path: "supplier/docs", element: <SupplierDocsPage />, title: "Документация API" },
];

export const pages: Page[] = [
  {
    path: "/dashboard",
    nested: (
      <>
        <Route index element={<DashboardIndex />} />
        {dashboardNavigation.map((s) => (
          <Route key={s.path} path={s.path} element={<><PageTitle title={s.title} />{s.element}</>} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </>
    ),
    element: <DashboardPage />,
  },
  { path: "/profile", element: <ProfilePage /> },
  { path: "/calendar", element: <CalendarPage /> },
];

export const navigation: Navs[] = [
  {
    categoryName: "Поставки",
    role: ["supplier"],
    navs: [
      { title: "Мои заявки", ico: LuClipboardList, path: "/dashboard/supplier/plans" },
      { title: "Новая заявка", ico: LuPackagePlus, path: "/dashboard/supplier/plans/new" },
      { title: "API-ключи", ico: LuKeyRound, path: "/dashboard/supplier/api-keys" },
      { title: "Документация", ico: LuBookOpen, path: "/dashboard/supplier/docs" },
    ],
  },
  {
    categoryName: "Данные",
    role: ["employee", "manager", "admin"],
    navs: [
      { title: "Блюда", ico: LuUtensilsCrossed, path: "/dashboard/dishes" },
      { title: "Новый заказ", ico: LuShoppingCart, path: "/dashboard/orders/new" },
    ],
  },
  {
    categoryName: "Управление",
    role: ["manager", "admin"],
    navs: [
      { title: "Аналитика", ico: LuChartColumn, path: "/dashboard/analytics" },
      { title: "Календарь", ico: LuCalendarDays, path: "/calendar" },
      { title: "Остатки", ico: LuWarehouse, path: "/dashboard/stock" },
      { title: "Заказы", ico: LuReceipt, path: "/dashboard/orders" },
      { title: "Поставки", ico: LuTruck, path: "/dashboard/deliveries" },
      { title: "Заявки поставщиков", ico: LuClipboardList, path: "/dashboard/supply-plans" },
      { title: "Новая поставка", ico: LuPackagePlus, path: "/dashboard/deliveries/new" },
    ],
  },
  {
    categoryName: "Администрирование",
    role: ["admin"],
    navs: [
      { title: "Сотрудники", ico: LuUsers, path: "/dashboard/team", saasOnly: true },
      { title: "Пользователи", ico: LuShieldCheck, path: "/dashboard/admin", selfHostedOnly: true },
    ],
  },
];
