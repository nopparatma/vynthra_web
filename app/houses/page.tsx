import FocusPage from '@/components/houses/FocusPage';

/** Rendered behind the DataProvider gate so skip instant-navigation validation. */
export const instant = false;

export default function HousesStartPage() {
  return <FocusPage />;
}
