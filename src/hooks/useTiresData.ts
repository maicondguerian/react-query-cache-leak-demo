import { useInfiniteQuery } from '@tanstack/react-query';
import { getTires } from '../fakeApi';
import { getEmployee } from '../session';
import { getConfig } from '../config';

export const useTiresData = () => {
  const scoped = getConfig().scopeKeysByCompany;
  const employee = getEmployee();

  return useInfiniteQuery({
    // ⭐ o ponto do bug: sem escopo, a key é idêntica entre contas
    queryKey: scoped ? ['tires', employee?.companyId] : ['tires'],
    queryFn: ({ pageParam }) => getTires(pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.content.length ? last.pageNumber + 1 : undefined),
    refetchOnWindowFocus: false,
    enabled: !!employee,
  });
};
