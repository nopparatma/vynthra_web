import RitualProvider from '@/components/houses/RitualProvider';

/** Rendered behind the DataProvider gate (Splash until data loads), so skip instant-navigation validation. */
export const instant = false;

export default function HousesLayout({ children }: { children: React.ReactNode }) {
  return <RitualProvider>{children}</RitualProvider>;
}
