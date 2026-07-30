import { useQuery } from '@tanstack/react-query';
import { getBranches } from '../fakeApi';
import { getEmployee } from '../session';
import { getConfig } from '../config';

/**
 * Query de opções de filtro com staleTime de 5 min — o padrão para dado que
 * "quase nunca muda".
 * É a prova mais dura do bug: NENHUMA requisição de revalidação acontece.
 */
export const useBranchesData = () => {
  const scoped = getConfig().scopeKeysByCompany;
  const employee = getEmployee();

  return useQuery({
    queryKey: scoped ? ['branches', employee?.companyId] : ['branches'],
    queryFn: getBranches,
    staleTime: 5 * 60 * 1000,
    enabled: !!employee,
  });
};
