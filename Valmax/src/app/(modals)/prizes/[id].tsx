import { useLocalSearchParams } from 'expo-router';

import { VoucherPage } from '@/pages/prizes/voucher/VoucherPage';

/** Route `/prizes/:id` — one prize's voucher with its QR code. */
export default function VoucherRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VoucherPage prizeId={id} />;
}
