import StartScreen from '@/components/houses/StartScreen';

/** Rendered behind the DataProvider gate so skip instant-navigation validation. */
export const instant = false;

export default function HousesStartPage() {
  return <StartScreen />;
}
