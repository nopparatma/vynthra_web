import Spread from '@/components/houses/Spread';

/** Rendered behind the DataProvider gate (Splash until data loads), so skip instant-navigation validation. */
export const instant = false;

export default function HousesSpreadPage() {
  return <Spread />;
}
