import SpreadPage from '@/components/houses/SpreadPage';

/** Rendered behind the DataProvider gate so skip instant-navigation validation. */
export const instant = false;

export default function HousesSpreadPage() {
  return <SpreadPage />;
}
