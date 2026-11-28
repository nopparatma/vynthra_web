import { DataGate } from '@/components/data/DataProvider';
import RitualProvider from '@/components/houses/RitualProvider';

/** Pages under /houses wait for the cards and houses (the gate shows a loading line), so skip instant-navigation validation. */
export const instant = false;

export default function HousesLayout({ children }: { children: React.ReactNode }) {
  return (
    <DataGate>
      <RitualProvider>{children}</RitualProvider>
    </DataGate>
  );
}
