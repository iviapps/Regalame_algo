import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Avatar, Fab, Page, ScreenHeader } from '@/components/ui';
import { WishFeed } from '@/components/WishFeed';
import { WishFilters, type Filters } from '@/components/WishFilters';
import { useTourTarget } from '@/lib/tour';

export default function MyWishesScreen() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<Filters>({});
  const tourAddWish = useTourTarget('add-wish');
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: api.wishes.tags });
  const filtering = Object.values(filters).some((v) => v !== undefined && v !== 'newest');
  const firstName = user?.displayName.split(' ')[0] ?? '';

  return (
    <Page>
      <WishFeed
        query={filters}
        header={
          <View>
            <ScreenHeader
              title={`Hola, ${firstName} 👋`}
              subtitle="Esto es lo que te gustaría"
              right={
                <Pressable onPress={() => router.push('/profile')} accessibilityLabel="Perfil" hitSlop={8}>
                  <Avatar name={user?.displayName ?? '?'} size={46} />
                </Pressable>
              }
            />
            <WishFilters value={filters} onChange={setFilters} tags={tags} />
          </View>
        }
        emptyTitle={filtering ? 'Nada con esos filtros' : 'Aún no tienes deseos'}
        emptyText={filtering ? 'Prueba a quitar algún filtro.' : 'Pulsa + para añadir lo primero que te gustaría.'}
      />
      <Fab ref={tourAddWish} onPress={() => router.push('/wish/form')} testID="add-wish" bottom={96} />
    </Page>
  );
}
