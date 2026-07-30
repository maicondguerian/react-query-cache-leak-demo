import { useQuery } from '@tanstack/react-query';
import { getVehicles } from '../fakeApi';
import { getEmployee } from '../session';

/**
 * ⭐ Este hook NUNCA é escopado, nem com scopeKeysByCompany ligado.
 *
 * Representa os call sites que ninguém lembrou de tocar. Num app real, escopar key
 * é uma correção manual hook a hook: os dois ou três que alguém reescreveu ficam
 * protegidos, e as centenas restantes continuam com a key crua.
 *
 * Com a variante 3 (só escopo de key), pneus corrigem e veículos continuam vazando.
 */
export const useVehiclesData = () => {
  const employee = getEmployee();

  return useQuery({
    queryKey: ['vehicles'],
    queryFn: getVehicles,
    staleTime: 5 * 60 * 1000,
    enabled: !!employee,
  });
};
