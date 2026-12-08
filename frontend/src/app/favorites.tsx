import { WishFeed } from '@/components/WishFeed';
import { Page } from '@/components/ui';
import { space } from '@/theme';

export default function FavoritesScreen() {
  return (
    <Page style={{ paddingTop: space.md }}>
      <WishFeed
        query={{ favorites: true }}
        emptyEmoji="❤️"
        emptyTitle="Sin favoritos"
        emptyText="Guarda deseos de tus amigos con ♥ para tenerlos a mano."
        bottomSpace={space.xxl}
      />
    </Page>
  );
}
