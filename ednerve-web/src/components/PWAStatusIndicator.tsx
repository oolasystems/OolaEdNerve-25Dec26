
import { useEffect, useState } from "react";
import { toast } from "sonner";

type ConnectionStatus = "online" | "offline";

interface PWAStatusIndicatorProps {
  showOnlineStatus?: boolean;
  className?: string;
}

export default function PWAStatusIndicator({
  showOnlineStatus = false,
  className = "",
}: PWAStatusIndicatorProps) {
  const [status, setStatus] = useState<ConnectionStatus>(
    navigator.onLine ? "online" : "offline"
  );

  useEffect(() => {
    const handleOnline = () => {
      setStatus("online");

      toast.success("Internet connection restored.", {
        description: "EdNerve can now communicate with the server.",
      });
    };

    const handleOffline = () => {
      setStatus("offline");

      toast.warning("You are currently offline.", {
        description:
          "Server-dependent operations are unavailable. Your ERP data may not be accessible.",
        duration: 5000,
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (status === "online" && !showOnlineStatus) {
    return null;
  }

  const isOnline = status === "online";

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium",
        isOnline
          ? "border-green-200 bg-green-50 text-green-700"
          : "border-amber-200 bg-amber-50 text-amber-700",
        className,
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "h-2 w-2 rounded-full",
          isOnline ? "bg-green-500" : "bg-amber-500",
        ].join(" ")}
      />

      {isOnline ? "Online" : "Offline"}
    </div>
  );
}
