import ReadingRoute from '@/components/houses/ReadingRoute';

/** Rendered behind the DataProvider gate so skip instant-navigation validation. */
export const instant = false;

export default function HouseReadingPage() {
  return <ReadingRoute />;
}
