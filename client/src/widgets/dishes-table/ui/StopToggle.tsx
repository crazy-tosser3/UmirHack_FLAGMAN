import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { useManualStop } from "@shared/stop-list";
import { LuPause, LuPlay } from "react-icons/lu";

export const StopToggle = ({ dishId, stopped }: { dishId: string; stopped: boolean }) => {
  const manualStop = useManualStop();
  const title = stopped ? "Вернуть в меню" : "Поставить в стоп-лист";

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={manualStop.isPending}
      onClick={() => manualStop.mutate({ dishId, stop: !stopped })}
      className={cn(
        "btn btn-icon btn-sm",
        stopped ? "bg-warn-soft text-warn hover:bg-ok-soft hover:text-ok" : "btn-ghost hover:bg-danger-soft hover:text-danger",
      )}
    >
      {stopped ? <LuPlay {...ico} /> : <LuPause {...ico} />}
    </button>
  );
};
