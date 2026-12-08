import { WishFeed } from '@/components/WishFeed';
import { Page } from '@/components/ui';
import { space } from '@/theme';

/** Deseos de otros que vas a regalar tú. Nadie más lo ve, y menos el dueño del deseo. */
export default function GiftsScreen() {
  return (
    <Page style={{ paddingTop: space.md }}>
      <WishFeed
        query={{ reservedByMe: true }}
        emptyEmoji="🎁"
        emptyTitle="Aún no vas a regalar nada"
        emptyText="Cuando pulses «Lo regalo yo» en un deseo de un amigo, aparecerá aquí. Solo lo ves tú."
        bottomSpace={space.xxl}
      />
    </Page>
  );
}
