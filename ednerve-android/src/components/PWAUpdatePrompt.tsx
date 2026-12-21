import { useEffect, useRef } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { toast } from "sonner";

export default function PWAUpdatePrompt() {
  const updateCheckInterval = useRef<number | null>(null);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: false,

    onRegisteredSW(_swUrl, registration) {
      console.info("[PWA] Service worker registered.");

      if (!registration) return;

      if (updateCheckInterval.current !== null) {
        window.clearInterval(updateCheckInterval.current);
      }

      // Check for a new deployment once per hour while online.
      updateCheckInterval.current = window.setInterval(() => {
        if (navigator.onLine) {
          registration.update().catch((error: unknown) => {
            console.warn("[PWA] Update check failed:", error);
          });
        }
      }, 60 * 60 * 1000);
    },

    onRegisterError(error) {
      console.error("[PWA] Service worker registration failed:", error);
    },
  });

  useEffect(() => {
    if (!needRefresh) return;

    const toastId = toast.info("A new version of EdNerve is available.", {
      description:
        "Update the application to access the latest features and improvements.",
      duration: Infinity,
      action: {
        label: "Update now",
        onClick: () => {
          void updateServiceWorker(true);
        },
      },
      cancel: {
        label: "Later",
        onClick: () => {
          setNeedRefresh(false);
        },
      },
    });

    return () => {
      toast.dismiss(toastId);
    };
  }, [needRefresh, setNeedRefresh, updateServiceWorker]);

  useEffect(() => {
    return () => {
      if (updateCheckInterval.current !== null) {
        window.clearInterval(updateCheckInterval.current);
        updateCheckInterval.current = null;
      }
    };
  }, []);

  return null;
}
