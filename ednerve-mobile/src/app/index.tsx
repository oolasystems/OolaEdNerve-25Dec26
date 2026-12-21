import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import { SplashBrand } from "@/components/ui/splash-brand";

export default function IndexRedirect() {
  const router = useRouter();
  const { isLoading, isAuthenticated, postAuthRoute } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      router.replace((postAuthRoute ?? "/dashboard") as never);
    } else {
      router.replace("/splash");
    }
  }, [isLoading, isAuthenticated, postAuthRoute, router]);

  return <SplashBrand />;
}
