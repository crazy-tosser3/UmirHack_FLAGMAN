import api from "@lib/api";
import { ico } from "@lib/icon";
import type { Unit } from "@lib/types";
import { cn, copyText } from "@lib/utils";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Spinner } from "@shared/spinner";
import { StatusTag, type StatusTone } from "@shared/status-tag";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LuChevronDown } from "react-icons/lu";

interface Reason {
  availableQuantity: number;
  expiresAt: string;
  explanation: string;
  ingredientId: string;
  ingredientName: string;
  unit: Unit;
}

interface Dish {
  availablePortions: number;
  calculatedAt: string;
  dishId: string;
  dishName: string;
  priority: number;
  reasons: Reason[];
}

const priorityTone = (priority: number): StatusTone => {
  if (priority > 80) return "danger";
  if (priority < 60) return "ok";
  return "warn";
};

const HotOffer = ({ dish }: { dish: Dish }) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <li className="flex flex-col gap-3 px-5 py-3">
      <div className="flex items-center gap-3">
        <StatusTag tone={priorityTone(dish.priority)} className="w-10 shrink-0 text-sm">
          {Math.floor(dish.priority)}
        </StatusTag>
        <p className="min-w-0 flex-1 truncate text-sm">{dish.dishName}</p>
        <button
          type="button"
          aria-label="Подробнее"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
          className="btn btn-ghost btn-icon btn-sm"
        >
          <LuChevronDown {...ico} className={cn("transition-transform", showDetails && "rotate-180")} />
        </button>
      </div>

      {showDetails && (
        <div className="ml-13 flex flex-col gap-3 text-sm">
          <ul className="flex flex-col gap-2">
            {dish.reasons.map((reason, index) => (
              <li key={index}>
                <p>{reason.ingredientName}</p>
                <p className="text-muted">{reason.explanation}</p>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => copyText(dish.dishId)}
            className="w-fit max-w-full truncate rounded text-xs tabular-nums text-faint transition-colors hover:text-fg"
          >
            ID: {dish.dishId}
          </button>
        </div>
      )}
    </li>
  );
};

const HotOffers = () => {
  const { data, isPending, isError } = useQuery({
    queryKey: ["hot-offers"],
    queryFn: async () => {
      const res = await api.get("/offers?limit=10&minPriority=30");
      return res.data;
    },
  });

  const showLoader = useDelayedValue(isPending, { minDisplay: 300 });
  const isEmpty = data?.items?.length === 0;

  return (
    <>
      <PageHeader as="h2" title="Горячие предложения" />

      {showLoader ? (
        <div className="grid flex-1 place-items-center p-10">
          <Spinner />
        </div>
      ) : isError ? (
        <div className="p-5">
          <Notice>Не удалось загрузить данные</Notice>
        </div>
      ) : isEmpty ? (
        <p className="p-10 text-center text-sm text-muted">Сейчас нечего продвигать</p>
      ) : (
        <ul className="max-h-96 divide-y divide-line overflow-auto">
          {data?.items.map((dish: Dish) => (
            <HotOffer dish={dish} key={dish.dishId} />
          ))}
        </ul>
      )}
    </>
  );
};

export default HotOffers;
