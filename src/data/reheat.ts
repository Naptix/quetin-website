/** The holiday reheating guide, from quetin.be/opwarmingsgids. */
export interface ReheatDish {
  name: string;
  steps: string[];
  times?: [string, string][];
  tip?: string;
}
export interface ReheatGroup {
  title: string;
  note?: string;
  dishes: ReheatDish[];
}

const ROOM_TEMP = 'Laat het vlees 1,5 uur vooraf op kamertemperatuur komen. Een kernthermometer geeft het beste resultaat.';

export const REHEAT: ReheatGroup[] = [
  {
    title: 'Hapjes en soep',
    dishes: [
      { name: 'Alle ovenhapjes', steps: ['Verwarm de oven voor op 180 °C.', 'Leg de hapjes op een bord.', 'Zet het bord 10 minuten in de oven.'] },
      { name: 'Soep', steps: ['Verwarm de soep in een steelpan op het vuur, net onder het kookpunt.'] },
    ],
  },
  {
    title: 'Voorgerechten',
    dishes: [
      { name: 'Vispannetje', steps: ['Verwarm de oven voor op 180 °C.', 'Zet de potjes op een ovenrooster.', 'Laat 15 minuten opwarmen.'] },
      { name: 'Sint-Jakobsschelp prestige', steps: ['Verwarm de oven voor op 180 °C.', 'Leg de schelpen in een ovenschaal.', 'Laat 20 minuten opwarmen en serveer in de schelp.'] },
      { name: 'Artisanale kaas- en garnaalkroketten', steps: ['Verwarm de friteuse voor op 170 °C.', 'Bak de kroketten 4 à 5 minuten.'] },
    ],
  },
  {
    title: 'Hoofdgerechten',
    note: 'Haal de hoofdgerechten minstens 30 minuten voor het opwarmen uit de koelkast.',
    dishes: [
      { name: 'Mechelse koekoek fine champagne', steps: ['Verwarm de oven voor op 150 °C.', 'Prik gaatjes in de folie.', 'Zet het bakje 20 minuten in de oven.'] },
      { name: 'Tongrolletjes in kreeftensaus', steps: ['Verwarm de oven voor op 150 °C.', 'Prik gaatjes in de folie.', 'Zet het bakje 15 minuten in de oven.'] },
      { name: 'Filet van jong hert', steps: ['Verwarm de oven voor op 140 °C.', 'Prik gaatjes in de folie.', 'Zet het bakje 20 minuten (rood) of 25 minuten (rosé) in de oven.'] },
      { name: 'Kalkoennootjes met zoete bessen', steps: ['Verwarm de oven voor op 150 °C.', 'Prik gaatjes in de folie.', 'Zet het bakje 20 minuten in de oven.'] },
      {
        name: 'Kalkoenrollade met kerstgehakt',
        steps: ['Verwarm de oven voor op 150 °C.', 'Schroei de rollade dicht in de pan en kruid daarna met peper en zout.', 'Reken 40 minuten per 500 g in de oven.', 'Klaar bij een kerntemperatuur van 68 °C.'],
        tip: ROOM_TEMP,
      },
    ],
  },
  {
    title: 'Kerstkalkoen',
    dishes: [
      {
        name: 'Voorgebakken kalkoen',
        steps: ['Verwarm de oven voor op 150 °C.', 'Zet onze schaal met de kalkoen in de oven.', 'Besprenkel de kalkoen geregeld met het bakvocht uit de schaal, zo droogt hij niet uit.', 'Klaar bij een kerntemperatuur van 58 °C.'],
        times: [['3 kg', '75 minuten'], ['4 kg', '90 minuten'], ['5 kg', '105 minuten']],
        tip: ROOM_TEMP,
      },
      {
        name: 'Niet-voorgebakken kalkoen',
        steps: ['Verwarm de oven voor op 220 °C.', 'Zet onze schaal met de kalkoen in de oven en zet de oven dan op 150 °C.', 'Besprenkel de kalkoen geregeld met gesmolten boter, zo droogt hij niet uit.', 'Klaar bij een kerntemperatuur van 68 °C.'],
        times: [['3 kg', '150 minuten'], ['4 kg', '180 minuten'], ['5 kg', '210 minuten']],
        tip: ROOM_TEMP,
      },
    ],
  },
  {
    title: 'Groenten, fruit en saus',
    dishes: [
      { name: 'Groenten en fruit', steps: ['Verwarm de oven voor op 150 °C.', 'Doe de groenten of het fruit in een ovenschaal.', 'Laat 10 à 12 minuten opwarmen.'] },
      { name: 'Saus', steps: ['Verwarm de saus in een steelpannetje, net onder het kookpunt.', 'Of 1 minuut op 600 W in een kommetje dat in de microgolfoven mag.'] },
    ],
  },
];
