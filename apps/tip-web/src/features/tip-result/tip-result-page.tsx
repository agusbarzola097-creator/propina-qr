import { TipResult } from './components/tip-result';

// Only the tipId in the path is used: the return URL's query string (payment_id, status) is
// never read, because the real state comes from the bff.
export function TipResultPage({ tipId }: { tipId: string }) {
  return <TipResult tipId={tipId} />;
}
