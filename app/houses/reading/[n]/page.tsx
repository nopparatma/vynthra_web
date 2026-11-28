import ReadingPage from '@/components/houses/ReadingPage';

/** Rendered behind the DataProvider gate so skip instant-navigation validation. */
export const instant = false;

export default function HouseReadingPage() {
  return <ReadingPage />;
}
