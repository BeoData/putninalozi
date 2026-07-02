/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Employee,
  Vehicle,
  City,
  Route,
  Company,
  AllowanceRate,
  TripRequest,
  TripRoute,
  TripExpense,
  TripCalculation,
  ActivityLog,
  User,
  Department
} from '../types';

const rawEmployeesData = [
  { name: 'Dušanka Škorić', email: 'dusanka.skoric@gcsrbg.org' },
  { name: 'David Škrijelj', email: 'david.skrijelj@gcsrbg.org' },
  { name: 'Miladin Smiljanić', email: 'miladin.smiljanic@gcsrbg.org' },
  { name: 'Lidija Smiljković', email: 'lidija.smiljkovic@gcsrbg.org' },
  { name: 'Aleksandra Sofronić', email: 'aleksandra.sofronic@gcsrbg.org' },
  { name: 'Igor Sopović', email: 'igor.sopovic@gcsrbg.org' },
  { name: 'Svetlana Spaskov', email: 'svetlana.spaskov@gcsrbg.org' },
  { name: 'Aleksandra Spasić', email: 'aleksandra.spasic@gcsrbg.org' },
  { name: 'Svetlana Spasić', email: 'svetlana.spasic@gcsrbg.org' },
  { name: 'Marija Spasojević', email: 'marija.spasojevic@gcsrbg.org' },
  { name: 'Branka Stakić Pantić', email: 'branka.stakic.pantic@gcsrbg.org' },
  { name: 'Sanja Stan', email: 'sanja.stan@gcsrbg.org' },
  { name: 'Aleksandar Stanković', email: 'aleksandar.stankovic@gcsrbg.org' },
  { name: 'Nikolina Stanković', email: 'nikolina.stankovic@gcsrbg.org' },
  { name: 'Radmila Stanković', email: 'radmila.stankovic@gcsrbg.org' },
  { name: 'Teodora Stanić', email: 'teodora.stanic@gcsrbg.org' },
  { name: 'Elizabet Stanojević', email: 'elizabet.stanojevic@gcsrbg.org' },
  { name: 'Verica Stanojević', email: 'verica.stanojevic@gcsrbg.org' },
  { name: 'Tatjana Stanojević', email: 'tatjana.stanojevic@gcsrbg.org' },
  { name: 'Katarina Stanojković', email: 'katarina.stanojkovic@gcsrbg.org' },
  { name: 'Emilija Stanojlović', email: 'emilija.stanojlovic@gcsrbg.org' },
  { name: 'Jelena Stefanović', email: 'jelena.stefanovic@gcsrbg.org' },
  { name: 'Jelena Stefanović (2)', email: 'stefanovic.jelena@gcsrbg.org' },
  { name: 'Dejan Stefanović', email: 'dejan.stefanovic@gcsrbg.org' },
  { name: 'Ivana Stefanović', email: 'ivana.stefanovic@gcsrbg.org' },
  { name: 'Branko Stevanović', email: 'branko.stevanovic@gcsrbg.org' },
  { name: 'Slavica Stevanović', email: 'slavica.stevanovic@gcsrbg.org' },
  { name: 'Mila Stepić', email: 'mila.stepic@gcsrbg.org' },
  { name: 'Anica Stojanović', email: 'anica.stojanovic@gcsrbg.org' },
  { name: 'Aleksandra Stojanović', email: 'aleksandra.stojanovic@gcsrbg.org' },
  { name: 'Biljana Stojanović', email: 'biljana.stojanovic@gcsrbg.org' },
  { name: 'Dragan Stojanović', email: 'dragan.stojanovic@gcsrbg.org' },
  { name: 'Vesna Stojanović', email: 'vesna.stojanovic@gcsrbg.org' },
  { name: 'Vladislava Stojanović', email: 'vladislava.stojanovic@gcsrbg.org' },
  { name: 'Gordana Stojević', email: 'gordana.stojevic@gcsrbg.org' },
  { name: 'Jelena Stojiljković', email: 'jelena.stojiljkovic@gcsrbg.org' },
  { name: 'Jelena Stojić', email: 'jelena.stojic@gcsrbg.org' },
  { name: 'Iva Stojičić', email: 'iva.stojicic@gcsrbg.org' },
  { name: 'Danijela Stojnić', email: 'danijela.stojnic@gcsrbg.org' },
  { name: 'Suzana Stojmenović Atanacković', email: 'suzana.stojmenovic.atanackovic@gcsrbg.org' },
  { name: 'Marija Strenka', email: 'marija.strenka@gcsrbg.org' },
  { name: 'Jelena Strmšek', email: 'jelena.strmsek@gcsrbg.org' },
  { name: 'Slađana Stupar', email: 'sladjana.stupar@gcsrbg.org' },
  { name: 'Marija Subotić', email: 'marija.subotic@gcsrbg.org' },
  { name: 'Zorica Subotić', email: 'zorica.subotic@gcsrbg.org' },
  { name: 'Mirjana Šuvaković', email: 'mirjana.suvakovic@gcsrbg.org' },
  { name: 'Ana Šutić', email: 'ana.sutic@gcsrbg.org' },
  { name: 'Vjera Šušak', email: 'vjera.susak@gcsrbg.org' },
  { name: 'Cvetana Tadić', email: 'cvetana.tadic@gcsrbg.org' },
  { name: 'Sara Tadić', email: 'sara.tadic@gcsrbg.org' },
  { name: 'Irena Tadić', email: 'irena.tadic@gcsrbg.org' },
  { name: 'Aleksandra Takač', email: 'aleksandra.takac@gcsrbg.org' },
  { name: 'Biljana Talijan Vasić', email: 'biljana.talijan.vasic@gcsrbg.org' }
];

const departmentsList = [
  'Barajevo', 'Voždovac', 'Vračar', 'Grocka', 'Zvezdara', 'Zemun', 'Lazarevac',
  'Mladenovac', 'Novi Beograd', 'Obrenovac', 'Palilula', 'Rakovica', 'Savski venac',
  'Sopot', 'Stari grad', 'Surčin', 'Čukarica'
];

const positions = [
  'Voditelj slučaja', 'Supervizor', 'Socijalni radnik', 'Psiholog',
  'Pravnik', 'Specijalni pedagog', 'Rukovodilac odeljenja', 'Koordinator službe'
];

export const mockEmployees: Employee[] = rawEmployeesData.map((e, idx) => {
  const parts = e.name.split(' ');
  const firstName = parts[0];
  const lastName = parts.slice(1).join(' ');
  
  const deptName = departmentsList[idx % departmentsList.length];
  
  const birthDay = String(10 + (idx % 20)).padStart(2, '0');
  const birthMonth = String(1 + (idx % 12)).padStart(2, '0');
  const jmbg = `${birthDay}${birthMonth}9857100${String(idx + 1).padStart(3, '0')}`;
  
  let pos = positions[idx % positions.length];
  if (e.name.includes('Aleksandar Stanković') || e.name.includes('Dejan Stefanović') || idx % 10 === 9) {
    pos = 'Vozač';
  }

  const phone = `+381 64 2${String(100 + idx)}`;
  const bankAccount = `160-${String(23456781 + idx)}-${String(10 + (idx % 90))}`;
  const address = `Ulica ${lastName.replace(' (2)', '')}a ${10 + idx}`;
  
  const supervisoryPositions = ['Rukovodilac odeljenja', 'Koordinator službe', 'Supervizor', 'Direktor'];
  return {
    id: `emp-${idx + 1}`,
    first_name: firstName,
    last_name: lastName,
    employee_id: jmbg,
    department: deptName,
    position: pos,
    bank_account: bankAccount,
    phone: phone,
    email: e.email,
    address: address,
    city: 'Beograd',
    is_active: true,
    is_supervisor: supervisoryPositions.includes(pos)
  };
});

export const mockUsers: User[] = [
  { id: 'emp-admin', name: 'Admin Administrator', email: 'admin.admin@gcsrbg.org', role: 'admin' },
  ...mockEmployees.map((emp, idx) => ({
    id: `emp-${idx + 1}`,
    name: `${emp.first_name} ${emp.last_name}`,
    email: emp.email,
    role: 'employee' as const,
    employee_id: emp.id
  }))
];

export const mockVehicles: Vehicle[] = [
  {
    id: 'veh-1',
    brand: 'Ford',
    model: 'Focus',
    license_plate: 'BG-3247-BU',
    year: 2019,
    fuel_type: 'dizel',
    fuel_consumption: 5.5,
    initial_odometer: 112000,
    current_odometer: 114650,
    is_owned: true,
    insurance_expiry: '2026-12-15',
    is_active: true
  },
  {
    id: 'veh-2',
    brand: 'Škoda',
    model: 'Octavia',
    license_plate: 'NS-102-ZX',
    year: 2021,
    fuel_type: 'benzin',
    fuel_consumption: 6.2,
    initial_odometer: 45000,
    current_odometer: 47200,
    is_owned: true,
    insurance_expiry: '2026-09-20',
    is_active: true
  },
  {
    id: 'veh-3',
    brand: 'Opel',
    model: 'Astra',
    license_plate: 'KG-518-AA',
    year: 2018,
    fuel_type: 'tng',
    fuel_consumption: 8.0,
    initial_odometer: 165000,
    current_odometer: 165800,
    is_owned: false,
    lease_company: 'UniCredit Leasing d.o.o.',
    insurance_expiry: '2026-08-11',
    is_active: true
  },
  {
    id: 'veh-4',
    brand: 'Toyota',
    model: 'Prius',
    license_plate: 'BG-991-EE',
    year: 2022,
    fuel_type: 'elektricno',
    fuel_consumption: 4.0, // ekvivalent struje
    initial_odometer: 15000,
    current_odometer: 16400,
    is_owned: true,
    insurance_expiry: '2027-02-28',
    is_active: true
  }
];

export const mockCities: City[] = [
  { id: 'cit-1', name: 'Beograd', postal_code: '11000', country: 'Srbija', region: 'Grad Beograd', is_active: true },
  { id: 'cit-2', name: 'Kruševac', postal_code: '37000', country: 'Srbija', region: 'Rasinski okrug', is_active: true },
  { id: 'cit-3', name: 'Novi Sad', postal_code: '21000', country: 'Srbija', region: 'Južnobački okrug', is_active: true },
  { id: 'cit-4', name: 'Niš', postal_code: '18000', country: 'Srbija', region: 'Nišavski okrug', is_active: true },
  { id: 'cit-5', name: 'Kragujevac', postal_code: '34000', country: 'Srbija', region: 'Šumadijski okrug', is_active: true },
  { id: 'cit-6', name: 'Subotica', postal_code: '24000', country: 'Srbija', region: 'Severnobački okrug', is_active: true }
];

export const mockRoutes: Route[] = [
  {
    id: 'rt-1',
    departure_city_id: 'cit-1', // Beograd
    arrival_city_id: 'cit-2', // Kruševac
    distance_km: 200,
    estimated_travel_time: 2.5,
    route_description: 'Auto-put E-75 do skretanja za Kruševac (Pojate), zatim magistralni put do Kruševca.',
    is_active: true
  },
  {
    id: 'rt-2',
    departure_city_id: 'cit-1', // Beograd
    arrival_city_id: 'cit-3', // Novi Sad
    distance_km: 80,
    estimated_travel_time: 1.0,
    route_description: 'Auto-put E-75 (NS-BG dionica) preko mosta Beška.',
    is_active: true
  },
  {
    id: 'rt-3',
    departure_city_id: 'cit-1', // Beograd
    arrival_city_id: 'cit-4', // Niš
    distance_km: 240,
    estimated_travel_time: 2.8,
    route_description: 'Auto-put E-75 direktno do Niša.',
    is_active: true
  },
  {
    id: 'rt-4',
    departure_city_id: 'cit-1', // Beograd
    arrival_city_id: 'cit-5', // Kragujevac
    distance_km: 140,
    estimated_travel_time: 1.8,
    route_description: 'Auto-put E-75 do Batočine, zatim magistralni put do Kragujevca.',
    is_active: true
  }
];

export const mockCompanies: Company[] = [];

export const mockAllowanceRates: AllowanceRate[] = [
  {
    id: 'rate-1',
    country: 'Srbija',
    currency: 'RSD',
    daily_allowance: 3000,
    accommodation_allowance: 8000,
    valid_from: '2026-01-01',
    is_active: true
  },
  {
    id: 'rate-2',
    country: 'Nemačka',
    currency: 'EUR',
    daily_allowance: 50,
    accommodation_allowance: 120,
    valid_from: '2026-01-01',
    is_active: true
  },
  {
    id: 'rate-3',
    country: 'Austrija',
    currency: 'EUR',
    daily_allowance: 45,
    accommodation_allowance: 110,
    valid_from: '2026-01-01',
    is_active: true
  }
];

// Seeded standard TripRequests
export const mockTripRequests: TripRequest[] = [
  {
    id: 'pn-1',
    request_number: 'PN-2026-05-00001',
    employee_id: 'emp-1', // Miloš Tomić
    vehicle_id: 'veh-1', // Ford Focus
    destination_id: 'cit-2', // Kruševac
    purpose: 'Kontrola vaspitnih mera i usaglašavanje ugovora o saradnji za treći kvartal.',
    departure_date: '2026-05-11',
    return_date: '2026-05-12',
    departure_time: '08:00',
    return_time: '16:00',
    status: 'completed',
    funding_code: 'PRODAJA-2026',
    advance_amount: 5000,
    created_by: 'emp-1',
    created_at: '2026-05-09T10:30:00Z',
    department_id: 'dep-17',
    department_name: 'Čukarica',
    department_address: 'Šumadijski trg 2, Čukarica',
    driver_employee_id: 'emp-10',
    planned_arrival_time: '10:30',
    route_relation: 'Beograd - Kruševac - Beograd',
    employee_position: 'Pravnik'
  },
  {
    id: 'pn-2',
    request_number: 'PN-2026-06-00002',
    employee_id: 'emp-2', // Marko Petrović
    vehicle_id: 'veh-2', // Škoda Octavia
    destination_id: 'cit-3', // Novi Sad
    purpose: 'Hitna tehnička podrška na serverskoj infrastrukturi i bekap sistemima.',
    departure_date: '2026-06-18',
    return_date: '2026-06-18',
    departure_time: '07:30',
    return_time: '19:45',
    status: 'completed',
    funding_code: 'TEH-POD',
    advance_amount: 0,
    created_by: 'emp-3',
    created_at: '2026-06-17T14:15:00Z',
    department_id: 'dep-1',
    department_name: 'Barajevo',
    department_address: 'Svetosavska 2, Barajevo',
    driver_employee_id: 'emp-10',
    planned_arrival_time: '09:00',
    route_relation: 'Beograd - Novi Sad - Beograd',
    employee_position: 'Voditelj slučaja'
  },
  {
    id: 'pn-3',
    request_number: 'PN-2026-06-00003',
    employee_id: 'emp-1', // Miloš Tomić
    vehicle_id: 'veh-1', // Ford Focus
    destination_id: 'cit-4', // Niš
    purpose: 'Prezentacija novog kataloga proizvoda i dogovor o uslovima isporuke.',
    departure_date: '2026-06-25',
    return_date: '2026-06-26',
    departure_time: '08:00',
    return_time: '17:00',
    status: 'approved',
    funding_code: 'PRODAJA-2026',
    advance_amount: 6000,
    created_by: 'emp-1',
    created_at: '2026-06-23T09:00:00Z',
    department_id: 'dep-17',
    department_name: 'Čukarica',
    department_address: 'Šumadijski trg 2, Čukarica',
    driver_employee_id: 'emp-10',
    planned_arrival_time: '10:30',
    route_relation: 'Beograd - Niš - Beograd',
    employee_position: 'Pravnik'
  },
  {
    id: 'pn-4',
    request_number: 'PN-2026-06-00004',
    employee_id: 'emp-3', // Ana Jovanović
    vehicle_id: 'veh-3', // Opel Astra
    destination_id: 'cit-1', // Beograd
    purpose: 'Sastanak sa eksternim revizorom radi analize finansijskih i poreskih izveštaja.',
    departure_date: '2026-06-28',
    return_date: '2026-06-28',
    departure_time: '09:00',
    return_time: '18:00',
    status: 'pending',
    funding_code: 'ADMIN-99',
    advance_amount: 1500,
    created_by: 'emp-2',
    created_at: '2026-06-24T08:30:00Z',
    department_id: 'dep-2',
    department_name: 'Voždovac',
    department_address: 'Ustanička 53, Voždovac',
    driver_employee_id: 'emp-10',
    planned_arrival_time: '10:00',
    route_relation: 'Beograd - Kragujevac - Beograd',
    employee_position: 'Supervizor'
  }
];

export const mockTripRoutes: TripRoute[] = [
  // Routes for pn-1
  {
    id: 'tr-1',
    trip_request_id: 'pn-1',
    route_order: 1,
    departure_city_id: 'cit-1', // Beograd
    arrival_city_id: 'cit-2', // Kruševac
    distance_km: 200,
    transport_type: 'Službeno vozilo',
    start_odometer: 112000,
    end_odometer: 112200,
    actual_departure: '2026-05-11 08:00',
    actual_arrival: '2026-05-11 10:30',
    notes: 'Uredna vožnja auto-putem.'
  },
  {
    id: 'tr-2',
    trip_request_id: 'pn-1',
    route_order: 2,
    departure_city_id: 'cit-2', // Kruševac
    arrival_city_id: 'cit-1', // Beograd
    distance_km: 200,
    transport_type: 'Službeno vozilo',
    start_odometer: 112200,
    end_odometer: 112400,
    actual_departure: '2026-05-12 13:30',
    actual_arrival: '2026-05-12 16:00',
    notes: 'Povratak u sedište kompanije.'
  },
  // Routes for pn-2
  {
    id: 'tr-3',
    trip_request_id: 'pn-2',
    route_order: 1,
    departure_city_id: 'cit-1', // Beograd
    arrival_city_id: 'cit-3', // Novi Sad
    distance_km: 80,
    transport_type: 'Službeno vozilo',
    start_odometer: 45000,
    end_odometer: 45080,
    actual_departure: '2026-06-18 07:30',
    actual_arrival: '2026-06-18 08:30'
  },
  {
    id: 'tr-4',
    trip_request_id: 'pn-2',
    route_order: 2,
    departure_city_id: 'cit-3', // Novi Sad
    arrival_city_id: 'cit-1', // Beograd
    distance_km: 80,
    transport_type: 'Službeno vozilo',
    start_odometer: 45080,
    end_odometer: 45160,
    actual_departure: '2026-06-18 18:45',
    actual_arrival: '2026-06-18 19:45'
  }
];

export const mockTripExpenses: TripExpense[] = [
  // Expenses for pn-1
  {
    id: 'exp-1',
    trip_request_id: 'pn-1',
    expense_type: 'toll',
    expense_date: '2026-05-11',
    description: 'Putarina Beograd - Pojate',
    amount: 720,
    currency: 'RSD',
    is_approved: true
  },
  {
    id: 'exp-2',
    trip_request_id: 'pn-1',
    expense_type: 'accommodation',
    expense_date: '2026-05-11',
    description: 'Smeštaj Hotel Rubin Kruševac (1 noćenje sa doručkom)',
    amount: 6200,
    currency: 'RSD',
    is_approved: true
  },
  {
    id: 'exp-3',
    trip_request_id: 'pn-1',
    expense_type: 'parking',
    expense_date: '2026-05-12',
    description: 'Parking u krugu klijenta',
    amount: 300,
    currency: 'RSD',
    is_approved: true
  },
  {
    id: 'exp-4',
    trip_request_id: 'pn-1',
    expense_type: 'toll',
    expense_date: '2026-05-12',
    description: 'Putarina Pojate - Beograd',
    amount: 720,
    currency: 'RSD',
    is_approved: true
  },
  // Expenses for pn-2
  {
    id: 'exp-5',
    trip_request_id: 'pn-2',
    expense_type: 'toll',
    expense_date: '2026-06-18',
    description: 'Putarina Beograd - Novi Sad (kružni)',
    amount: 540,
    currency: 'RSD',
    is_approved: true
  }
];

export const mockTripCalculations: TripCalculation[] = [
  // Calculation for pn-1 (32 hours = 1 full day, remainder 8 hours = +0.5 day -> total 1.5 days or 2 days according to standard round up? Wait, the pseudo code has total_days = ceil(hours/24).
  // Let's see: 32 hours. ceil(32/24) = 2 days. 2 days * 3000 RSD = 6000 RSD allowance.
  // Expenses: 720 + 6200 + 300 + 720 = 7940 RSD.
  // Grand total: 6000 + 7940 = 13940 RSD.
  // Advance amount: 5000 RSD.
  // Final amount (to pay employee): 13940 - 5000 = 8940 RSD.
  {
    id: 'calc-1',
    trip_request_id: 'pn-1',
    departure_datetime: '2026-05-11 08:00',
    return_datetime: '2026-05-12 16:00',
    total_hours: 32,
    total_days: 2,
    daily_allowance_rate: 3000,
    total_allowance: 6000,
    total_transport_cost: 0,
    total_other_costs: 7940,
    grand_total: 13940,
    final_amount: 8940,
    attachments_count: 4,
    report_text: 'Sastanci su uspešno održani. Klijent Kruševac Promet je potpisao ugovor za Q3 sa povećanim obimom porudžbina za 12%. Smeštaj i putni troškovi opravdani priloženim računima.',
    is_finalized: true,
    finalized_at: '2026-05-13T12:00:00Z'
  },
  // Calculation for pn-2 (12.25 hours -> 1 day = 3000 RSD. Expenses: 540 RSD. Grand total: 3540 RSD. Advance: 0 RSD. Final: 3540 RSD.)
  {
    id: 'calc-2',
    trip_request_id: 'pn-2',
    departure_datetime: '2026-06-18 07:30',
    return_datetime: '2026-06-18 19:45',
    total_hours: 12,
    total_days: 1,
    daily_allowance_rate: 3000,
    total_allowance: 3000,
    total_transport_cost: 0,
    total_other_costs: 540,
    grand_total: 3540,
    final_amount: 3540,
    attachments_count: 1,
    report_text: 'Otklonjen kvar na glavnom serveru baze podataka u Novom Sadu. Zamenjen oštećen mrežni kabl i optimizovan indeks tabela. Sistem ponovo funkcioniše punim kapacitetom.',
    is_finalized: true,
    finalized_at: '2026-06-19T09:30:00Z'
  }
];

export const mockActivityLogs: ActivityLog[] = [
  {
    id: 'log-1',
    user_id: 'emp-1',
    user_name: 'Miloš Tomić',
    action: 'kreiran',
    table_name: 'trip_requests',
    record_id: 'pn-1',
    record_display: 'PN-2026-05-00001',
    created_at: '2026-05-09T10:30:00Z'
  },
  {
    id: 'log-2',
    user_id: 'emp-2',
    user_name: 'Jelena Kovačević',
    action: 'odobren',
    table_name: 'trip_requests',
    record_id: 'pn-1',
    record_display: 'PN-2026-05-00001',
    created_at: '2026-05-10T08:15:00Z'
  },
  {
    id: 'log-3',
    user_id: 'emp-1',
    user_name: 'Miloš Tomić',
    action: 'izmenjen',
    table_name: 'trip_calculations',
    record_id: 'calc-1',
    record_display: 'PN-2026-05-00001',
    created_at: '2026-05-12T17:00:00Z'
  },
  {
    id: 'log-4',
    user_id: 'emp-2',
    user_name: 'Jelena Kovačević',
    action: 'obračunat',
    table_name: 'trip_requests',
    record_id: 'pn-1',
    record_display: 'PN-2026-05-00001',
    created_at: '2026-05-13T12:00:00Z'
  }
];

export const mockDepartments: Department[] = [
  { id: 'dep-1', name: 'Barajevo', address: 'Svetosavska 2, Barajevo', is_active: true },
  { id: 'dep-2', name: 'Voždovac', address: 'Ustanička 53, Voždovac', is_active: true },
  { id: 'dep-3', name: 'Vračar', address: 'Njegoševa 77, Vračar', is_active: true },
  { id: 'dep-4', name: 'Grocka', address: 'Bulevar oslobođenja 39, Grocka', is_active: true },
  { id: 'dep-5', name: 'Zvezdara', address: 'Bulevar kralja Aleksandra 77, Zvezdara', is_active: true },
  { id: 'dep-6', name: 'Zemun', address: 'Magistratski trg 1, Zemun', is_active: true },
  { id: 'dep-7', name: 'Lazarevac', address: 'Karađorđeva 42, Lazarevac', is_active: true },
  { id: 'dep-8', name: 'Mladenovac', address: 'Janka Katića 6, Mladenovac', is_active: true },
  { id: 'dep-9', name: 'Novi Beograd', address: 'Bulevar Mihajla Pupina 167, Novi Beograd', is_active: true },
  { id: 'dep-10', name: 'Obrenovac', address: 'Vuka Karadžića 74, Obrenovac', is_active: true },
  { id: 'dep-11', name: 'Palilula', address: 'Takovska 12, Palilula', is_active: true },
  { id: 'dep-12', name: 'Rakovica', address: 'Miška Kranjca 12, Rakovica', is_active: true },
  { id: 'dep-13', name: 'Savski venac', address: 'Kneza Miloša 69, Savski venac', is_active: true },
  { id: 'dep-14', name: 'Sopot', address: 'Kosmajski trg 5, Sopot', is_active: true },
  { id: 'dep-15', name: 'Stari grad', address: 'Makedonska 42, Stari grad', is_active: true },
  { id: 'dep-16', name: 'Surčin', address: 'Vojvođanska 79, Surčin', is_active: true },
  { id: 'dep-17', name: 'Čukarica', address: 'Šumadijski trg 2, Čukarica', is_active: true }
];

