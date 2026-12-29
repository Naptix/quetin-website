import type { LocationId, PickupDay } from '../../data/shop';
import { Segmented } from './Segmented';

interface Props { day: 'alle' | PickupDay; loc: 'alle' | LocationId; onDay: (day: 'alle' | PickupDay) => void; onLoc: (loc: 'alle' | LocationId) => void }

/** Which pick-up day and place a page is about. */
export function PickupFilter({ day, loc, onDay, onLoc }: Props) {
  return (
    <>
      <Segmented label="Afhaaldag" value={day} onChange={onDay} options={[['alle', 'Alle dagen'], ['24/12', '24 december'], ['31/12', '31 december']]} />
      <Segmented label="Afhaalplaats" value={loc} onChange={onLoc} options={[['alle', 'Beide'], ['M', 'Winkel'], ['S', 'Afhaalpunt']]} />
    </>
  );
}
