import { ico } from "@lib/icon";
import { isStaff } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { PageHeader } from "@shared/page-header";
import type { IconType } from "react-icons";
import { LuPackagePlus, LuShoppingCart } from "react-icons/lu";
import { NavLink } from "react-router-dom";

interface Action {
  title: string;
  path: string;
  ico: IconType;
  staffOnly?: boolean;
  primary?: boolean;
}

const ACTIONS: Action[] = [
  { title: "Новый заказ", path: "/dashboard/orders/new", ico: LuShoppingCart, primary: true },
  { title: "Новая поставка", path: "/dashboard/deliveries/new", ico: LuPackagePlus, staffOnly: true },
];

const FastActions = () => {
  const { user } = useAuth();
  const staff = user ? isStaff(user.role) : false;

  return (
    <>
      <PageHeader as="h2" title="Быстрые действия" />
      <div className="flex flex-col gap-3 p-5">
        {ACTIONS.filter((a) => staff || !a.staffOnly).map((action) => (
          <NavLink
            key={action.path}
            to={action.path}
            className={action.primary ? "btn btn-primary h-11 justify-start" : "btn btn-secondary h-11 justify-start"}
          >
            <action.ico {...ico} />
            {action.title}
          </NavLink>
        ))}
      </div>
    </>
  );
};

export default FastActions;
