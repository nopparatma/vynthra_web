import { DataGate } from '@/components/data/DataProvider';
import RitualProvider from '@/components/houses/RitualProvider';

export const instant = false;

export default function HousesLayout({ children }: { children: React.ReactNode }) {
  return (
    <DataGate>
      <RitualProvider>{children}</RitualProvider>
    </DataGate>
  );
}
