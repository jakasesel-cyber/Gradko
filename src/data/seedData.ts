import type { DailyEntry, GradkoStoreState, Project } from '../types/gradko';

export const SEED_PROJECTS: Project[] = [
  {
    id: 'proj-siska',
    name: 'Poslovno-stanovanjski objekt Šiška',
    location: 'Celovška cesta 142, Ljubljana',
    client: 'Investgradnja d.o.o.',
    startDate: '2026-04-14',
    expectedEndDate: '2026-11-30',
    description:
      'Novogradnja štirinadstropnega poslovno-stanovanjskega objekta s podzemno garažo v dveh etažah. Obseg del vključuje zemeljska dela, armiranobetonsko konstrukcijo, izvedbo toplotne fasade ter zunanjo ureditev dvorišča.',
    status: 'V izvajanju',
    historicalHours: 944,
    createdAt: '2026-04-14T07:00:00.000Z',
    updatedAt: '2026-11-28T16:30:00.000Z',
  },
  {
    id: 'proj-domzale',
    name: 'Osnovna šola Domžale – prizidek',
    location: 'Šolska ulica 8, Domžale',
    client: 'Občina Domžale',
    startDate: '2026-03-12',
    expectedEndDate: '2026-12-18',
    description:
      'Gradnja novega dvoetažnega prizidka k osnovni šoli z učilnicami, kabineti in energetsko sanacijo povezovalnega hodnika.',
    status: 'V izvajanju',
    historicalHours: 780,
    createdAt: '2026-03-12T07:00:00.000Z',
    updatedAt: '2026-11-27T15:45:00.000Z',
  },
  {
    id: 'proj-hoce',
    name: 'Logistični center Hoče – faza II',
    location: 'Obrtna cona 4, Hoče',
    client: 'Štajerska logistika d.d.',
    startDate: '2027-01-15',
    expectedEndDate: '2027-09-30',
    description:
      'Pripravljalna dela za razširitev visokoregalnega skladišča in manipulativnega platoja za težka tovorna vozila.',
    status: 'Načrtovano',
    historicalHours: 0,
    createdAt: '2026-10-10T09:00:00.000Z',
    updatedAt: '2026-10-10T09:00:00.000Z',
  },
  {
    id: 'proj-savinja',
    name: 'Sanacija mostu čez Savinjo',
    location: 'Mariborska cesta, Celje',
    client: 'DRSI',
    startDate: '2026-02-05',
    expectedEndDate: '2026-09-15',
    description:
      'Konstrukcijska sanacija mostnih opornikov, obnova hidroizolacije in zamenjava dilatacijskih naprav ter varnostnih ograj.',
    status: 'Zaključeno',
    historicalHours: 488,
    createdAt: '2026-02-05T07:00:00.000Z',
    updatedAt: '2026-09-15T16:00:00.000Z',
  },
  {
    id: 'proj-koper',
    name: 'Vrtec Koper – energetska prenova',
    location: 'Cesta Zore Perello-Godina 3, Koper',
    client: 'Mestna občina Koper',
    startDate: '2026-09-01',
    expectedEndDate: '2027-02-28',
    description:
      'Celovita energetska prenova objekta vrtca: toplotna izolacija zunanjih sten, menjava stavbnega pohištva in sanacija ravne strehe.',
    status: 'V izvajanju',
    historicalHours: 260,
    createdAt: '2026-09-01T07:00:00.000Z',
    updatedAt: '2026-11-24T15:00:00.000Z',
  },
];

export const SEED_ENTRIES: DailyEntry[] = [
  {
    id: 'entry-128',
    reportNumber: 'GD-2026-128',
    projectId: 'proj-siska',
    date: '2026-11-28',
    weather: 'Oblačno, 6 °C, brez padavin',
    workers: 14,
    hours: 112,
    description:
      'Betoniranje temeljne plošče v sektorju B z avtomešalci in črpalko. Izvedeno vibriranje betona ter kontrola zaščitnega sloja armature pred zalivanjem. Po končanem betoniranju je bila površina zaščitena pred izsuševanjem.',
    materials: [
      { id: 'mat-1', name: 'Beton C25/30', quantity: 24.5, unit: 'm³' },
      { id: 'mat-2', name: 'Armaturne mreže Q335', quantity: 18, unit: 'kos' },
      { id: 'mat-3', name: 'Distančniki za armaturo 30 mm', quantity: 120, unit: 'kos' },
    ],
    photos: [
      {
        id: 'photo-1',
        url: '/images/gradbisce-betoniranje.svg',
        filename: 'temeljna_plosca_01.svg',
        caption: 'Betoniranje temeljne plošče, sektor B',
        dateLabel: '28. 11. 2026',
      },
      {
        id: 'photo-2',
        url: '/images/gradbisce-konstrukcija.svg',
        filename: 'gradbisce_pregled_02.svg',
        caption: 'Splošni pogled na objekt in žerjav',
        dateLabel: '28. 11. 2026',
      },
    ],
    notes:
      'Opravljen redni pregled gradbišča s strani odgovornega nadzornika (ing. Gregor Vidmar). Vsi varnostni ukrepi na gradbišču so upoštevani, brez pripomb.',
    siteManagerName: 'Marko Novak',
    supervisorName: 'ing. Gregor Vidmar',
    createdAt: '2026-11-28T16:15:00.000Z',
    updatedAt: '2026-11-28T16:15:00.000Z',
  },
  {
    id: 'entry-127',
    reportNumber: 'GD-2026-127',
    projectId: 'proj-domzale',
    date: '2026-11-27',
    weather: 'Hladno in jasno, 4 °C',
    workers: 9,
    hours: 72,
    description:
      'Montaža kamene volne debeline 16 cm na zahodni fasadi prizidka, sidranje plošč ter nanos osnovnega lepilnega sloja z armirno mrežico.',
    materials: [
      { id: 'mat-4', name: 'Fasadna kamena volna 16 cm', quantity: 84, unit: 'm²' },
      { id: 'mat-5', name: 'Fasadno lepilo za lepljenje in armiranje', quantity: 420, unit: 'kg' },
      { id: 'mat-6', name: 'Fasadna sidra 200 mm', quantity: 520, unit: 'kos' },
    ],
    photos: [
      {
        id: 'photo-3',
        url: '/images/gradbisce-fasada.svg',
        filename: 'fasada_zahod_domzale.svg',
        caption: 'Montaža toplotne izolacije na zahodni fasadi',
        dateLabel: '27. 11. 2026',
      },
    ],
    notes:
      'Dela potekajo po terminskem planu. Preverjena stabilnost fasadnega odra pred pričetkom izmene.',
    siteManagerName: 'Marko Novak',
    supervisorName: 'mag. Mateja Kralj',
    createdAt: '2026-11-27T15:30:00.000Z',
    updatedAt: '2026-11-27T15:30:00.000Z',
  },
  {
    id: 'entry-126',
    reportNumber: 'GD-2026-126',
    projectId: 'proj-siska',
    date: '2026-11-26',
    weather: 'Delno oblačno, 8 °C',
    workers: 11,
    hours: 88,
    description:
      'Opaženje nosilnih stebrov v 2. nadstropju, namestitev opornikov in geodetska kontrola osi pred naslednjo fazo betoniranja.',
    materials: [
      { id: 'mat-7', name: 'Ločilno olje za opaž', quantity: 15, unit: 'kg' },
      { id: 'mat-8', name: 'Vezalna žica za armaturo', quantity: 25, unit: 'kg' },
    ],
    photos: [
      {
        id: 'photo-4',
        url: '/images/gradbisce-konstrukcija.svg',
        filename: 'opazenje_stebrov_02.svg',
        caption: 'Napredek konstrukcije v 2. nadstropju',
        dateLabel: '26. 11. 2026',
      },
    ],
    notes: 'Geodetska izmera osi potrjena brez odstopanj.',
    siteManagerName: 'Marko Novak',
    supervisorName: 'ing. Gregor Vidmar',
    createdAt: '2026-11-26T16:00:00.000Z',
    updatedAt: '2026-11-26T16:00:00.000Z',
  },
  {
    id: 'entry-125',
    reportNumber: 'GD-2026-125',
    projectId: 'proj-siska',
    date: '2026-11-25',
    weather: 'Jasno, 10 °C',
    workers: 12,
    hours: 96,
    description:
      'Vgradnja armaturnih košev in priprava elektro inštalacijskih prebojev v medetažni plošči.',
    materials: [
      { id: 'mat-9', name: 'Rebrasto betonarsko jeklo B500B', quantity: 1.8, unit: 't' },
      { id: 'mat-10', name: 'Zaščitne elektro cevi fi 32 mm', quantity: 95, unit: 'm' },
    ],
    photos: [
      {
        id: 'photo-5',
        url: '/images/gradbisce-fasada.svg',
        filename: 'priprava_odra_22.svg',
        caption: 'Priprava fasadnega odra na severni strani',
        dateLabel: '22. 11. 2026',
      },
    ],
    notes: 'Dobava armature izvedena ob 07:30 po predvidenem urniku.',
    siteManagerName: 'Marko Novak',
    supervisorName: 'ing. Gregor Vidmar',
    createdAt: '2026-11-25T16:00:00.000Z',
    updatedAt: '2026-11-25T16:00:00.000Z',
  },
];

export const INITIAL_SEED_STATE: GradkoStoreState = {
  projects: SEED_PROJECTS,
  entries: SEED_ENTRIES,
};
