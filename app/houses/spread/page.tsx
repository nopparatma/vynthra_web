import Spread from '@/components/houses/Spread';

/** Rendered behind the DataProvider gate so skip instant-navigation validation. */
export const instant = false;

export default function HousesSpreadPage() {
  return <Spread />;
}
