import Reading from '@/components/houses/Reading';

/** Rendered behind the DataProvider gate (Splash until data loads), so skip instant-navigation validation. */
export const instant = false;

export default function HouseReadingPage() {
  return <Reading />;
}
