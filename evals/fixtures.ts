// evals/fixtures.ts
export interface FixtureScenario {
  id: 'scenario_a' | 'scenario_b' | 'scenario_c' | 'scenario_d';
  name: string;
  transcript: string;
  groundTruth: {
    plate: string;
    party: string;
    material: string;
    quantity: number;
    unit: string;
    site?: string;
    driver?: string;
    advanceBhattaPaise?: number;
    needsOverride: boolean;
  };
}

export const FIXTURE_SCENARIOS: FixtureScenario[] = [
  {
    id: 'scenario_a',
    name: 'Scenario (a): Self-correction M20->M25, Vibhuti Khand, Ramesh 500 bhatta',
    transcript:
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya.',
    groundTruth: {
      plate: 'UP32 KT 4412',
      party: 'Verma Constructions',
      material: 'M25',
      quantity: 6.0,
      unit: 'cum',
      site: 'Vibhuti Khand',
      driver: 'Ramesh Kumar',
      advanceBhattaPaise: 50000,
      needsOverride: false,
    },
  },
  {
    id: 'scenario_b',
    name: 'Scenario (b): Ambient noise tag, Balaji Shaheed Path, M30 saade paanch (5.5) cum, Suresh 400 bhatta',
    transcript:
      '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko char sau bhatta.',
    groundTruth: {
      plate: 'UP32 MN 8810',
      party: 'Shree Balaji Infra',
      material: 'M30',
      quantity: 5.5,
      unit: 'cum',
      site: 'Shaheed Path',
      driver: 'Suresh Yadav',
      advanceBhattaPaise: 40000,
      needsOverride: false,
    },
  },
  {
    id: 'scenario_c',
    name: 'Scenario (c): Tipper steel 10 ton Apex Builders (missing site disambiguation / single site auto-resolution)',
    transcript: 'UP78 BR 2109 par 10 ton 12mm steel Apex Builders ko bhej do.',
    groundTruth: {
      plate: 'UP78 BR 2109',
      party: 'Apex Builders',
      material: '12MM_TMT',
      quantity: 10.0,
      unit: 'ton',
      site: 'Hazratganj',
      needsOverride: false,
    },
  },
  {
    id: 'scenario_d',
    name: 'Scenario (d): Capacity override flow (8 cum M25 in 6 cum transit mixer)',
    transcript:
      'UP32 KT 4412 mein 8 cum M25 daal do Verma Constructions Vibhuti Khand ke liye.',
    groundTruth: {
      plate: 'UP32 KT 4412',
      party: 'Verma Constructions',
      material: 'M25',
      quantity: 8.0,
      unit: 'cum',
      site: 'Vibhuti Khand',
      needsOverride: true,
    },
  },
];
