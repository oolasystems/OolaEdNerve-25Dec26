import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query";
import { studentApi } from "@/services/student-service";

export function useServices() {
  return useQuery({
    queryKey: queryKeys.student.services,
    queryFn: studentApi.getServices,
  });
}