import { useEffect } from "react";
import { useRouter } from "expo-router";
import { SplashBrand } from "@/components/ui/splash-brand";
import { useAuth } from "@/contexts/auth-context";

export default function SplashScreen() {
  const router = useRouter();
  const { isLoading, isAuthenticated, postAuthRoute } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      router.replace((isAuthenticated ? (postAuthRoute ?? "/dashboard") : "/(auth)/login") as never);
    }, 1100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isLoading, isAuthenticated, postAuthRoute, router]);

  return <SplashBrand />;
}
