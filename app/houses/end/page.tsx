import End from '@/components/houses/End';

/** Rendered behind the DataProvider gate (Splash until data loads), so skip instant-navigation validation. */
export const instant = false;

export default function HousesEndPage() {
  return <End />;
}
