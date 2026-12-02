import { useState } from 'react';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Fab, Page } from '@/components/ui';
import { WishFeed } from '@/components/WishFeed';
import { WishFilters, type Filters } from '@/components/WishFilters';
import { useTourTarget } from '@/lib/tour';

export default function MyWishesScreen() {
  const [filters, setFilters] = useState<Filters>({});
  const tourAddWish = useTourTarget('add-wish');
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: api.wishes.tags });
  const filtering = Object.values(filters).some((v) => v !== undefined && v !== 'newest');

  return (
    <Page>
      <WishFeed
        query={filters}
        header={<WishFilters value={filters} onChange={setFilters} tags={tags} />}
        emptyTitle={filtering ? 'Nada con esos filtros' : 'Aún no tienes deseos'}
        emptyText={filtering ? 'Prueba a quitar algún filtro.' : 'Pulsa + para añadir lo primero que te gustaría.'}
      />
      <Fab ref={tourAddWish} onPress={() => router.push('/wish/form')} testID="add-wish" />
    </Page>
  );
}
