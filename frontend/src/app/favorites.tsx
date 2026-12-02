import { WishFeed } from '@/components/WishFeed';
import { Page } from '@/components/ui';

export default function FavoritesScreen() {
  return (
    <Page>
      <WishFeed
        query={{ favorites: true }}
        emptyTitle="Sin favoritos"
        emptyText="Guarda deseos de tus amigos con ☆ para tenerlos a mano."
      />
    </Page>
  );
}
