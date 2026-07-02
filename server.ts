import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { DatabaseSync } from 'node:sqlite';

const app = express();
const PORT = 3000;

app.use(express.json());

// Built-in Node.js v22 SQLite asynchronous wrapper (zero GLIBC native binary dependencies)
class ServerDB {
  private db: DatabaseSync;
  constructor(filename: string) {
    this.db = new DatabaseSync(filename);
  }
  async exec(sql: string) {
    return this.db.exec(sql);
  }
  async all(sql: string, params: any[] = []) {
    const sanitized = params.map(p => p === undefined ? null : p);
    const stmt = this.db.prepare(sql);
    return stmt.all(...sanitized) as any[];
  }
  async get(sql: string, params: any[] = []) {
    const sanitized = params.map(p => p === undefined ? null : p);
    const stmt = this.db.prepare(sql);
    return stmt.get(...sanitized);
  }
  async run(sql: string, params: any[] = []) {
    if (!sql.includes('?') && params.length === 0) {
      return this.db.exec(sql);
    }
    const sanitized = params.map(p => p === undefined ? null : p);
    const stmt = this.db.prepare(sql);
    return stmt.run(...sanitized);
  }
}

// Helper to handle boolean mapping between SQLite (0/1) and JS/TS (false/true)
const BOOLEAN_KEYS = ['is_active', 'is_owned', 'is_partner', 'is_approved', 'is_finalized', 'is_supervisor', 'child_transport_required'];
function hashPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function mapRowToClient(row: any) {
  if (!row) return row;
  const mapped = { ...row };
  for (const key of BOOLEAN_KEYS) {
    if (key in mapped && mapped[key] !== null && mapped[key] !== undefined) {
      mapped[key] = mapped[key] === 1;
    }
  }
  return mapped;
}

function mapRowToDB(row: any) {
  if (!row) return row;
  const mapped = { ...row };
  for (const key of BOOLEAN_KEYS) {
    if (key in mapped && mapped[key] !== null && mapped[key] !== undefined) {
      if (typeof mapped[key] === 'boolean') {
        mapped[key] = mapped[key] ? 1 : 0;
      }
    }
  }
  return mapped;
}

async function startServer() {
  // Initialize SQLite database using built-in node:sqlite
  const db = new ServerDB('./database.sqlite');

  console.log('Successfully connected to SQLite database at "./database.sqlite"');

  // Create tables if they do not exist
  await db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      first_name TEXT,
      last_name TEXT,
      employee_id TEXT,
      department TEXT,
      position TEXT,
      bank_account TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      city TEXT,
      is_active INTEGER,
      is_supervisor INTEGER DEFAULT 0,
      system_access INTEGER DEFAULT 0,
      system_email TEXT,
      system_password_hash TEXT,
      system_role TEXT
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      brand TEXT,
      model TEXT,
      license_plate TEXT,
      year INTEGER,
      fuel_type TEXT,
      fuel_consumption REAL,
      initial_odometer REAL,
      current_odometer REAL,
      is_owned INTEGER,
      lease_company TEXT,
      insurance_expiry TEXT,
      is_active INTEGER
    );

    CREATE TABLE IF NOT EXISTS cities (
      id TEXT PRIMARY KEY,
      name TEXT,
      postal_code TEXT,
      country TEXT,
      region TEXT,
      is_active INTEGER
    );

    CREATE TABLE IF NOT EXISTS routes (
      id TEXT PRIMARY KEY,
      departure_city_id TEXT,
      arrival_city_id TEXT,
      distance_km REAL,
      estimated_travel_time REAL,
      route_description TEXT,
      is_active INTEGER
    );

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT,
      pib TEXT,
      address TEXT,
      city TEXT,
      phone TEXT,
      email TEXT,
      contact_person TEXT,
      is_partner INTEGER,
      is_active INTEGER
    );

    CREATE TABLE IF NOT EXISTS allowance_rates (
      id TEXT PRIMARY KEY,
      country TEXT,
      currency TEXT,
      daily_allowance REAL,
      accommodation_allowance REAL,
      valid_from TEXT,
      is_active INTEGER
    );

    CREATE TABLE IF NOT EXISTS trip_requests (
      id TEXT PRIMARY KEY,
      request_number TEXT,
      employee_id TEXT,
      vehicle_id TEXT,
      destination_id TEXT,
      purpose TEXT,
      departure_date TEXT,
      return_date TEXT,
      departure_time TEXT,
      return_time TEXT,
      status TEXT,
      funding_code TEXT,
      advance_amount REAL,
      created_by TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS trip_routes (
      id TEXT PRIMARY KEY,
      trip_request_id TEXT,
      route_order INTEGER,
      departure_city_id TEXT,
      arrival_city_id TEXT,
      distance_km REAL,
      transport_type TEXT,
      start_odometer REAL,
      end_odometer REAL,
      actual_departure TEXT,
      actual_arrival TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS trip_expenses (
      id TEXT PRIMARY KEY,
      trip_request_id TEXT,
      expense_type TEXT,
      expense_date TEXT,
      description TEXT,
      amount REAL,
      currency TEXT,
      is_approved INTEGER
    );

    CREATE TABLE IF NOT EXISTS trip_calculations (
      id TEXT PRIMARY KEY,
      trip_request_id TEXT,
      departure_datetime TEXT,
      return_datetime TEXT,
      total_hours REAL,
      total_days REAL,
      daily_allowance_rate REAL,
      total_allowance REAL,
      total_transport_cost REAL,
      total_other_costs REAL,
      grand_total REAL,
      final_amount REAL,
      attachments_count INTEGER,
      report_text TEXT,
      is_finalized INTEGER,
      finalized_at TEXT
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_name TEXT,
      action TEXT,
      table_name TEXT,
      record_id TEXT,
      record_display TEXT,
      old_values TEXT,
      new_values TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT,
      address TEXT,
      is_active INTEGER
    );
  `);

  // Migrate trip_requests table to add missing columns dynamically
  try {
    const tableInfo = await db.all("PRAGMA table_info(trip_requests)");
    const columns = tableInfo.map((c: any) => c.name);
    
    const newCols = [
      { name: 'department_id', type: 'TEXT' },
      { name: 'department_name', type: 'TEXT' },
      { name: 'department_address', type: 'TEXT' },
      { name: 'driver_employee_id', type: 'TEXT' },
      { name: 'planned_arrival_time', type: 'TEXT' },
      { name: 'planned_arrival_date', type: 'TEXT' },
      { name: 'route_relation', type: 'TEXT' },
      { name: 'employee_position', type: 'TEXT' },
      { name: 'travelers_json', type: 'TEXT' },
      { name: 'other_travelers', type: 'TEXT' },
      { name: 'child_transport_required', type: 'INTEGER DEFAULT 0' },
      { name: 'child_birth_year', type: 'TEXT' },
      { name: 'short_trip_reason', type: 'TEXT' },
      { name: 'attachment_note', type: 'TEXT' }
    ];

    // Migrate employees table for auth/access fields
    const empInfo = await db.all("PRAGMA table_info(employees)");
    const empCols = empInfo.map((c: any) => c.name);
    if (!empCols.includes('is_supervisor')) {
      await db.run("ALTER TABLE employees ADD COLUMN is_supervisor INTEGER DEFAULT 0");
      console.log("Added is_supervisor column to employees table");
    }
    if (!empCols.includes('system_access')) {
      await db.run("ALTER TABLE employees ADD COLUMN system_access INTEGER DEFAULT 0");
    }
    if (!empCols.includes('system_email')) {
      await db.run("ALTER TABLE employees ADD COLUMN system_email TEXT");
    }
    if (!empCols.includes('system_password_hash')) {
      await db.run("ALTER TABLE employees ADD COLUMN system_password_hash TEXT");
    }
    if (!empCols.includes('system_role')) {
      await db.run("ALTER TABLE employees ADD COLUMN system_role TEXT");
    }

    for (const col of newCols) {
      if (!columns.includes(col.name)) {
        await db.run(`ALTER TABLE trip_requests ADD COLUMN ${col.name} ${col.type}`);
        console.log(`Successfully added missing column '${col.name}' to trip_requests table`);
      }
    }
  } catch (err) {
    console.error("Error migrating trip_requests table:", err);
  }

  // Seed employees/users in one model
  const belgradeCheck = await db.get("SELECT COUNT(*) as count FROM employees WHERE email = 'dusanka.skoric@gcsrbg.org'");
  if (!belgradeCheck || (belgradeCheck as any).count === 0) {
    console.log('Detecting missing seed records. Clearing tables for clean update...');
    await db.run('DELETE FROM employees');
    await db.run('DELETE FROM departments');
    await db.run('DELETE FROM trip_requests');
    await db.run('DELETE FROM trip_calculations');
    await db.run('DELETE FROM trip_expenses');
    await db.run('DELETE FROM trip_routes');
    await db.run('DELETE FROM companies');
  }

  const employeeCount = await db.get('SELECT COUNT(*) as count FROM employees');
  if (employeeCount.count === 0) {
    console.log('Seeding Belgrade users and employees...');
    
    const rawEmployees = [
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

    const employees = rawEmployees.map((e, idx) => {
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
        is_active: 1,
        is_supervisor: supervisoryPositions.includes(pos) ? 1 : 0
      };
    });

    // Insert employees
    for (const emp of employees) {
      await db.run(
        `INSERT INTO employees (id, first_name, last_name, employee_id, department, position, bank_account, phone, email, address, city, is_active, is_supervisor)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [emp.id, emp.first_name, emp.last_name, emp.employee_id, emp.department, emp.position, emp.bank_account, emp.phone, emp.email, emp.address, emp.city, emp.is_active, emp.is_supervisor]
      );
    }

    const accessSeed = [
      { id: 'emp-1', system_access: 1, system_email: 'admin.admin@gcsrbg.org', system_password_hash: hashPassword('admin'), system_role: 'admin' },
      { id: 'emp-2', system_access: 1, system_email: 'dusanka.skoric@gcsrbg.org', system_password_hash: hashPassword('10019857100001'), system_role: 'employee' },
      { id: 'emp-3', system_access: 1, system_email: 'david.skrijelj@gcsrbg.org', system_password_hash: hashPassword('10029857100002'), system_role: 'employee' }
    ];
    for (const a of accessSeed) {
      await db.run(
        'UPDATE employees SET system_access = ?, system_email = ?, system_password_hash = ?, system_role = ? WHERE id = ?',
        [a.system_access, a.system_email, a.system_password_hash, a.system_role, a.id]
      );
    }
  }

  const accessCount = await db.get('SELECT COUNT(*) as count FROM employees WHERE system_access = 1');
  if (!accessCount || (accessCount as any).count === 0) {
    await db.run(
      'UPDATE employees SET system_access = 1, system_email = ?, system_password_hash = ?, system_role = ? WHERE id = ?',
      ['admin.admin@gcsrbg.org', hashPassword('admin'), 'admin', 'emp-1']
    );
    await db.run(
      'UPDATE employees SET system_access = 1, system_email = ?, system_password_hash = ?, system_role = ? WHERE id = ?',
      ['dusanka.skoric@gcsrbg.org', hashPassword('11029857100002'), 'employee', 'emp-2']
    );
    await db.run(
      'UPDATE employees SET system_access = 1, system_email = ?, system_password_hash = ?, system_role = ?, is_supervisor = 1 WHERE id = ?',
      ['miladin.smiljanic@gcsrbg.org', hashPassword('10039857100003'), 'employee', 'emp-3']
    );
    await db.run(
      'UPDATE employees SET system_access = 0, system_email = NULL, system_password_hash = NULL, system_role = NULL WHERE id NOT IN (?, ?, ?)',
      ['emp-1', 'emp-2', 'emp-3']
    );
  }

  await db.run("UPDATE trip_requests SET created_by = CASE created_by WHEN ['u','-1'].join('') THEN 'emp-1' WHEN ['u','-2'].join('') THEN 'emp-3' WHEN ['u','-3'].join('') THEN 'emp-2' ELSE created_by END");
  await db.run("UPDATE activity_logs SET user_id = CASE user_id WHEN ['u','-1'].join('') THEN 'emp-1' WHEN ['u','-2'].join('') THEN 'emp-3' WHEN ['u','-3'].join('') THEN 'emp-2' ELSE user_id END");

  // Seed initial data if tables are empty
  const vehiclesCount = await db.get('SELECT COUNT(*) as count FROM vehicles');
  if (vehiclesCount.count === 0) {

    // Vehicles
    const vehicles = [
      { id: 'veh-1', brand: 'Ford', model: 'Focus', license_plate: 'BG-3247-BU', year: 2019, fuel_type: 'dizel', fuel_consumption: 5.5, initial_odometer: 112000, current_odometer: 114650, is_owned: 1, lease_company: null, insurance_expiry: '2026-12-15', is_active: 1 },
      { id: 'veh-2', brand: 'Škoda', model: 'Octavia', license_plate: 'NS-102-ZX', year: 2021, fuel_type: 'benzin', fuel_consumption: 6.2, initial_odometer: 45000, current_odometer: 47200, is_owned: 1, lease_company: null, insurance_expiry: '2026-09-20', is_active: 1 },
      { id: 'veh-3', brand: 'Opel', model: 'Astra', license_plate: 'KG-518-AA', year: 2018, fuel_type: 'tng', fuel_consumption: 8.0, initial_odometer: 165000, current_odometer: 165800, is_owned: 0, lease_company: 'UniCredit Leasing d.o.o.', insurance_expiry: '2026-08-11', is_active: 1 },
      { id: 'veh-4', brand: 'Toyota', model: 'Prius', license_plate: 'BG-991-EE', year: 2022, fuel_type: 'elektricno', fuel_consumption: 4.0, initial_odometer: 15000, current_odometer: 16400, is_owned: 1, lease_company: null, insurance_expiry: '2027-02-28', is_active: 1 }
    ];
    for (const v of vehicles) {
      await db.run(
        `INSERT INTO vehicles (id, brand, model, license_plate, year, fuel_type, fuel_consumption, initial_odometer, current_odometer, is_owned, lease_company, insurance_expiry, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [v.id, v.brand, v.model, v.license_plate, v.year, v.fuel_type, v.fuel_consumption, v.initial_odometer, v.current_odometer, v.is_owned, v.lease_company, v.insurance_expiry, v.is_active]
      );
    }

    // Cities
    const cities = [
      { id: 'cit-1', name: 'Beograd', postal_code: '11000', country: 'Srbija', region: 'Grad Beograd', is_active: 1 },
      { id: 'cit-2', name: 'Kruševac', postal_code: '37000', country: 'Srbija', region: 'Rasinski okrug', is_active: 1 },
      { id: 'cit-3', name: 'Novi Sad', postal_code: '21000', country: 'Srbija', region: 'Južnobački okrug', is_active: 1 },
      { id: 'cit-4', name: 'Niš', postal_code: '18000', country: 'Srbija', region: 'Nišavski okrug', is_active: 1 },
      { id: 'cit-5', name: 'Kragujevac', postal_code: '34000', country: 'Srbija', region: 'Šumadijski okrug', is_active: 1 },
      { id: 'cit-6', name: 'Subotica', postal_code: '24000', country: 'Srbija', region: 'Severnobački okrug', is_active: 1 }
    ];
    for (const c of cities) {
      await db.run(
        `INSERT INTO cities (id, name, postal_code, country, region, is_active) VALUES (?, ?, ?, ?, ?, ?)`,
        [c.id, c.name, c.postal_code, c.country, c.region, c.is_active]
      );
    }

    // Routes
    const routes = [
      { id: 'rt-1', departure_city_id: 'cit-1', arrival_city_id: 'cit-2', distance_km: 200, estimated_travel_time: 2.5, route_description: 'Auto-put E-75 do skretanja za Kruševac (Pojate), zatim magistralni put do Kruševca.', is_active: 1 },
      { id: 'rt-2', departure_city_id: 'cit-1', arrival_city_id: 'cit-3', distance_km: 80, estimated_travel_time: 1.0, route_description: 'Auto-put E-75 (NS-BG dionica) preko mosta Beška.', is_active: 1 },
      { id: 'rt-3', departure_city_id: 'cit-1', arrival_city_id: 'cit-4', distance_km: 240, estimated_travel_time: 2.8, route_description: 'Auto-put E-75 direktno do Niša.', is_active: 1 },
      { id: 'rt-4', departure_city_id: 'cit-1', arrival_city_id: 'cit-5', distance_km: 140, estimated_travel_time: 1.8, route_description: 'Auto-put E-75 do Batočine, zatim magistralni put do Kragujevca.', is_active: 1 }
    ];
    for (const r of routes) {
      await db.run(
        `INSERT INTO routes (id, departure_city_id, arrival_city_id, distance_km, estimated_travel_time, route_description, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [r.id, r.departure_city_id, r.arrival_city_id, r.distance_km, r.estimated_travel_time, r.route_description, r.is_active]
      );
    }

    // Companies
    const companies = [
      { id: 'comp-1', name: 'Kruševac Promet d.o.o.', pib: '100234567', address: 'Kosovska 15', city: 'Kruševac', phone: '+381 37 444-555', email: 'office@krusevacpromet.rs', contact_person: 'Ime Prezime Kontakta', is_partner: 1, is_active: 1 },
      { id: 'comp-2', name: 'NIS a.d. Novi Sad', pib: '104052309', address: 'Narodnog Fronta 12', city: 'Novi Sad', phone: '+381 21 481-1111', email: 'kontakt@nis.rs', contact_person: 'Ime Prezime Kontakta', is_partner: 1, is_active: 1 },
      { id: 'comp-3', name: 'Telekom Srbija a.d.', pib: '100000300', address: 'Takovska 2', city: 'Beograd', phone: '+381 11 333-4444', email: 'info@telekom.rs', contact_person: 'Ime Prezime Kontakta', is_partner: 0, is_active: 1 }
    ];
    for (const comp of companies) {
      await db.run(
        `INSERT INTO companies (id, name, pib, address, city, phone, email, contact_person, is_partner, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [comp.id, comp.name, comp.pib, comp.address, comp.city, comp.phone, comp.email, comp.contact_person, comp.is_partner, comp.is_active]
      );
    }

    // Allowance rates
    const allowanceRates = [
      { id: 'rate-1', country: 'Srbija', currency: 'RSD', daily_allowance: 3000, accommodation_allowance: 8000, valid_from: '2026-01-01', is_active: 1 },
      { id: 'rate-2', country: 'Nemačka', currency: 'EUR', daily_allowance: 50, accommodation_allowance: 120, valid_from: '2026-01-01', is_active: 1 },
      { id: 'rate-3', country: 'Austrija', currency: 'EUR', daily_allowance: 45, accommodation_allowance: 110, valid_from: '2026-01-01', is_active: 1 }
    ];
    for (const rate of allowanceRates) {
      await db.run(
        `INSERT INTO allowance_rates (id, country, currency, daily_allowance, accommodation_allowance, valid_from, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [rate.id, rate.country, rate.currency, rate.daily_allowance, rate.accommodation_allowance, rate.valid_from, rate.is_active]
      );
    }

    // Trip requests
    const tripRequests = [
      { id: 'pn-1', request_number: 'PN-2026-05-00001', employee_id: 'emp-1', vehicle_id: 'veh-1', destination_id: 'cit-2', purpose: 'Kontrola vaspitnih mera i usaglašavanje ugovora o saradnji za treći kvartal.', departure_date: '2026-05-11', return_date: '2026-05-12', departure_time: '08:00', return_time: '16:00', status: 'completed', funding_code: 'PRODAJA-2026', advance_amount: 5000, created_by: 'emp-1', created_at: '2026-05-09T10:30:00Z', department_id: 'dep-17', department_name: 'Čukarica', department_address: 'Šumadijski trg 2, Čukarica', driver_employee_id: 'emp-10', planned_arrival_time: '10:30', route_relation: 'Beograd - Kruševac - Beograd', employee_position: 'Pravnik' },
      { id: 'pn-2', request_number: 'PN-2026-06-00002', employee_id: 'emp-2', vehicle_id: 'veh-2', destination_id: 'cit-3', purpose: 'Hitna tehnička podrška na serverskoj infrastrukturi i bekap sistemima.', departure_date: '2026-06-18', return_date: '2026-06-18', departure_time: '07:30', return_time: '19:45', status: 'completed', funding_code: 'TEH-POD', advance_amount: 0, created_by: 'emp-3', created_at: '2026-06-17T14:15:00Z', department_id: 'dep-1', department_name: 'Barajevo', department_address: 'Svetosavska 2, Barajevo', driver_employee_id: 'emp-10', planned_arrival_time: '09:00', route_relation: 'Beograd - Novi Sad - Beograd', employee_position: 'Voditelj slučaja' },
      { id: 'pn-3', request_number: 'PN-2026-06-00003', employee_id: 'emp-1', vehicle_id: 'veh-1', destination_id: 'cit-4', purpose: 'Prezentacija novog kataloga proizvoda i dogovor o uslovima isporuke.', departure_date: '2026-06-25', return_date: '2026-06-26', departure_time: '08:00', return_time: '17:00', status: 'approved', funding_code: 'PRODAJA-2026', advance_amount: 6000, created_by: 'emp-1', created_at: '2026-06-23T09:00:00Z', department_id: 'dep-17', department_name: 'Čukarica', department_address: 'Šumadijski trg 2, Čukarica', driver_employee_id: 'emp-10', planned_arrival_time: '10:30', route_relation: 'Beograd - Niš - Beograd', employee_position: 'Pravnik' },
      { id: 'pn-4', request_number: 'PN-2026-06-00004', employee_id: 'emp-3', vehicle_id: 'veh-3', destination_id: 'cit-1', purpose: 'Sastanak sa eksternim revizorom radi analize finansijskih i poreskih izveštaja.', departure_date: '2026-06-28', return_date: '2026-06-28', departure_time: '09:00', return_time: '18:00', status: 'pending', funding_code: 'ADMIN-99', advance_amount: 1500, created_by: 'emp-2', created_at: '2026-06-24T08:30:00Z', department_id: 'dep-2', department_name: 'Voždovac', department_address: 'Ustanička 53, Voždovac', driver_employee_id: 'emp-10', planned_arrival_time: '10:00', route_relation: 'Beograd - Kragujevac - Beograd', employee_position: 'Supervizor' }
    ];
    for (const tr of tripRequests) {
      await db.run(
        `INSERT INTO trip_requests (id, request_number, employee_id, vehicle_id, destination_id, purpose, departure_date, return_date, departure_time, return_time, status, funding_code, advance_amount, created_by, created_at, department_id, department_name, department_address, driver_employee_id, planned_arrival_time, route_relation, employee_position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tr.id, tr.request_number, tr.employee_id, tr.vehicle_id, tr.destination_id, tr.purpose, tr.departure_date, tr.return_date, tr.departure_time, tr.return_time, tr.status, tr.funding_code, tr.advance_amount, tr.created_by, tr.created_at, tr.department_id, tr.department_name, tr.department_address, tr.driver_employee_id, tr.planned_arrival_time, tr.route_relation, tr.employee_position]
      );
    }

    // Trip routes
    const tripRoutes = [
      { id: 'tr-1', trip_request_id: 'pn-1', route_order: 1, departure_city_id: 'cit-1', arrival_city_id: 'cit-2', distance_km: 200, transport_type: 'Službeno vozilo', start_odometer: 112000, end_odometer: 112200, actual_departure: '2026-05-11 08:00', actual_arrival: '2026-05-11 10:30', notes: 'Uredna vožnja auto-putem.' },
      { id: 'tr-2', trip_request_id: 'pn-1', route_order: 2, departure_city_id: 'cit-2', arrival_city_id: 'cit-1', distance_km: 200, transport_type: 'Službeno vozilo', start_odometer: 112200, end_odometer: 112400, actual_departure: '2026-05-12 13:30', actual_arrival: '2026-05-12 16:00', notes: 'Povratak u sedište kompanije.' },
      { id: 'tr-3', trip_request_id: 'pn-2', route_order: 1, departure_city_id: 'cit-1', arrival_city_id: 'cit-3', distance_km: 80, transport_type: 'Službeno vozilo', start_odometer: 45000, end_odometer: 45080, actual_departure: '2026-06-18 07:30', actual_arrival: '2026-06-18 08:30', notes: null },
      { id: 'tr-4', trip_request_id: 'pn-2', route_order: 2, departure_city_id: 'cit-3', arrival_city_id: 'cit-1', distance_km: 80, transport_type: 'Službeno vozilo', start_odometer: 45080, end_odometer: 45160, actual_departure: '2026-06-18 18:45', actual_arrival: '2026-06-18 19:45', notes: null }
    ];
    for (const trRoute of tripRoutes) {
      await db.run(
        `INSERT INTO trip_routes (id, trip_request_id, route_order, departure_city_id, arrival_city_id, distance_km, transport_type, start_odometer, end_odometer, actual_departure, actual_arrival, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [trRoute.id, trRoute.trip_request_id, trRoute.route_order, trRoute.departure_city_id, trRoute.arrival_city_id, trRoute.distance_km, trRoute.transport_type, trRoute.start_odometer, trRoute.end_odometer, trRoute.actual_departure, trRoute.actual_arrival, trRoute.notes]
      );
    }

    // Trip expenses
    const tripExpenses = [
      { id: 'exp-1', trip_request_id: 'pn-1', expense_type: 'toll', expense_date: '2026-05-11', description: 'Putarina Beograd - Pojate', amount: 720, currency: 'RSD', is_approved: 1 },
      { id: 'exp-2', trip_request_id: 'pn-1', expense_type: 'accommodation', expense_date: '2026-05-11', description: 'Smeštaj Hotel Rubin Kruševac (1 noćenje sa doručkom)', amount: 6200, currency: 'RSD', is_approved: 1 },
      { id: 'exp-3', trip_request_id: 'pn-1', expense_type: 'parking', expense_date: '2026-05-12', description: 'Parking u krugu klijenta', amount: 300, currency: 'RSD', is_approved: 1 },
      { id: 'exp-4', trip_request_id: 'pn-1', expense_type: 'toll', expense_date: '2026-05-12', description: 'Putarina Pojate - Beograd', amount: 720, currency: 'RSD', is_approved: 1 },
      { id: 'exp-5', trip_request_id: 'pn-2', expense_type: 'toll', expense_date: '2026-06-18', description: 'Putarina Beograd - Novi Sad (kružni)', amount: 540, currency: 'RSD', is_approved: 1 }
    ];
    for (const exp of tripExpenses) {
      await db.run(
        `INSERT INTO trip_expenses (id, trip_request_id, expense_type, expense_date, description, amount, currency, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [exp.id, exp.trip_request_id, exp.expense_type, exp.expense_date, exp.description, exp.amount, exp.currency, exp.is_approved]
      );
    }

    // Trip calculations
    const tripCalculations = [
      { id: 'calc-1', trip_request_id: 'pn-1', departure_datetime: '2026-05-11 08:00', return_datetime: '2026-05-12 16:00', total_hours: 32, total_days: 2, daily_allowance_rate: 3000, total_allowance: 6000, total_transport_cost: 0, total_other_costs: 7940, grand_total: 13940, final_amount: 8940, attachments_count: 4, report_text: 'Sastanci su uspešno održani. Klijent Kruševac Promet je potpisao ugovor za Q3 sa povećanim obimom porudžbina za 12%. Smeštaj i putni troškovi opravdani priloženim računima.', is_finalized: 1, finalized_at: '2026-05-13T12:00:00Z' },
      { id: 'calc-2', trip_request_id: 'pn-2', departure_datetime: '2026-06-18 07:30', return_datetime: '2026-06-18 19:45', total_hours: 12, total_days: 1, daily_allowance_rate: 3000, total_allowance: 3000, total_transport_cost: 0, total_other_costs: 540, grand_total: 3540, final_amount: 3540, attachments_count: 1, report_text: 'Otklonjen kvar na glavnom serveru baze podataka u Novom Sadu. Zamenjen oštećen mrežni kabl i optimizovan indeks tabela. Sistem ponovo funkcioniše punim kapacitetom.', is_finalized: 1, finalized_at: '2026-06-19T09:30:00Z' }
    ];
    for (const calc of tripCalculations) {
      await db.run(
        `INSERT INTO trip_calculations (id, trip_request_id, departure_datetime, return_datetime, total_hours, total_days, daily_allowance_rate, total_allowance, total_transport_cost, total_other_costs, grand_total, final_amount, attachments_count, report_text, is_finalized, finalized_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [calc.id, calc.trip_request_id, calc.departure_datetime, calc.return_datetime, calc.total_hours, calc.total_days, calc.daily_allowance_rate, calc.total_allowance, calc.total_transport_cost, calc.total_other_costs, calc.grand_total, calc.final_amount, calc.attachments_count, calc.report_text, calc.is_finalized, calc.finalized_at]
      );
    }

    // Activity logs
    const activityLogs = [
      { id: 'log-1', user_id: 'emp-1', user_name: 'Ime Prezime', action: 'kreiran', table_name: 'trip_requests', record_id: 'pn-1', record_display: 'PN-2026-05-00001', old_values: null, new_values: null, created_at: '2026-05-09T10:30:00Z' },
      { id: 'log-2', user_id: 'emp-2', user_name: 'Admin Administrator', action: 'odobren', table_name: 'trip_requests', record_id: 'pn-1', record_display: 'PN-2026-05-00001', old_values: null, new_values: null, created_at: '2026-05-10T08:15:00Z' },
      { id: 'log-3', user_id: 'emp-1', user_name: 'Ime Prezime', action: 'izmenjen', table_name: 'trip_calculations', record_id: 'calc-1', record_display: 'PN-2026-05-00001', old_values: null, new_values: null, created_at: '2026-05-12T17:00:00Z' },
      { id: 'log-4', user_id: 'emp-2', user_name: 'Admin Administrator', action: 'obračunat', table_name: 'trip_requests', record_id: 'pn-1', record_display: 'PN-2026-05-00001', old_values: null, new_values: null, created_at: '2026-05-13T12:00:00Z' }
    ];
    for (const log of activityLogs) {
      await db.run(
        `INSERT INTO activity_logs (id, user_id, user_name, action, table_name, record_id, record_display, old_values, new_values, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [log.id, log.user_id, log.user_name, log.action, log.table_name, log.record_id, log.record_display, log.old_values, log.new_values, log.created_at]
      );
    }

    console.log('Database seeded successfully!');
  }

  // Seed departments if empty (always checked, independent of other seed triggers)
  const departmentsCount = await db.get('SELECT COUNT(*) as count FROM departments');
  if (departmentsCount.count === 0) {
    console.log('Seeding initial departments...');
    const departments = [
      { id: 'dep-1', name: 'Barajevo', address: 'Svetosavska 2, Barajevo', is_active: 1 },
      { id: 'dep-2', name: 'Voždovac', address: 'Ustanička 53, Voždovac', is_active: 1 },
      { id: 'dep-3', name: 'Vračar', address: 'Njegoševa 77, Vračar', is_active: 1 },
      { id: 'dep-4', name: 'Grocka', address: 'Bulevar oslobođenja 39, Grocka', is_active: 1 },
      { id: 'dep-5', name: 'Zvezdara', address: 'Bulevar kralja Aleksandra 77, Zvezdara', is_active: 1 },
      { id: 'dep-6', name: 'Zemun', address: 'Magistratski trg 1, Zemun', is_active: 1 },
      { id: 'dep-7', name: 'Lazarevac', address: 'Karađorđeva 42, Lazarevac', is_active: 1 },
      { id: 'dep-8', name: 'Mladenovac', address: 'Janka Katića 6, Mladenovac', is_active: 1 },
      { id: 'dep-9', name: 'Novi Beograd', address: 'Bulevar Mihajla Pupina 167, Novi Beograd', is_active: 1 },
      { id: 'dep-10', name: 'Obrenovac', address: 'Vuka Karadžića 74, Obrenovac', is_active: 1 },
      { id: 'dep-11', name: 'Palilula', address: 'Takovska 12, Palilula', is_active: 1 },
      { id: 'dep-12', name: 'Rakovica', address: 'Miška Kranjca 12, Rakovica', is_active: 1 },
      { id: 'dep-13', name: 'Savski venac', address: 'Kneza Miloša 69, Savski venac', is_active: 1 },
      { id: 'dep-14', name: 'Sopot', address: 'Kosmajski trg 5, Sopot', is_active: 1 },
      { id: 'dep-15', name: 'Stari grad', address: 'Makedonska 42, Stari grad', is_active: 1 },
      { id: 'dep-16', name: 'Surčin', address: 'Vojvođanska 79, Surčin', is_active: 1 },
      { id: 'dep-17', name: 'Čukarica', address: 'Šumadijski trg 2, Čukarica', is_active: 1 }
    ];
    for (const dep of departments) {
      await db.run(
        `INSERT INTO departments (id, name, address, is_active) VALUES (?, ?, ?, ?)`,
        [dep.id, dep.name, dep.address, dep.is_active]
      );
    }
  }

  // ------------------- API ROUTES -------------------

  // Helper route to reset the database to clean slate if requested
  app.post('/api/reset-db', async (req, res) => {
    try {
      await db.exec(`
        DELETE FROM employees;
        DELETE FROM vehicles;
        DELETE FROM cities;
        DELETE FROM routes;
        DELETE FROM companies;
        DELETE FROM allowance_rates;
        DELETE FROM trip_requests;
        DELETE FROM trip_routes;
        DELETE FROM trip_expenses;
        DELETE FROM trip_calculations;
        DELETE FROM activity_logs;
        DELETE FROM departments;
      `);
      res.json({ success: true, message: 'Database reset successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Dynamic entity endpoint generator
  const registerCRUDEndpoints = (entityName: string, tableName: string) => {
    // GET all
    app.get(`/api/${entityName}`, async (req, res) => {
      try {
        const rows = await db.all(`SELECT * FROM ${tableName}`);
        res.json(rows.map(mapRowToClient));
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    });

    // POST bulk/overwrite or single insert
    app.post(`/api/${entityName}`, async (req, res) => {
      try {
        const data = req.body;
        if (Array.isArray(data)) {
          // Transaction or bulk overwrite
          await db.run('BEGIN TRANSACTION');
          await db.run(`DELETE FROM ${tableName}`);
          for (const item of data) {
            const dbItem = mapRowToDB(item);
            const keys = Object.keys(dbItem);
            const placeholders = keys.map(() => '?').join(', ');
            const query = `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
            await db.run(query, Object.values(dbItem));
          }
          await db.run('COMMIT');
          const rows = await db.all(`SELECT * FROM ${tableName}`);
          res.json(rows.map(mapRowToClient));
        } else {
          // Single insert
          const dbItem = mapRowToDB(data);
          const keys = Object.keys(dbItem);
          const placeholders = keys.map(() => '?').join(', ');
          const query = `INSERT OR REPLACE INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
          await db.run(query, Object.values(dbItem));
          res.json({ success: true, item: data });
        }
      } catch (err: any) {
        try { await db.run('ROLLBACK'); } catch {}
        res.status(500).json({ error: err.message });
      }
    });
  };

  registerCRUDEndpoints('employees', 'employees');
  registerCRUDEndpoints('vehicles', 'vehicles');
  registerCRUDEndpoints('cities', 'cities');
  registerCRUDEndpoints('routes', 'routes');
  registerCRUDEndpoints('companies', 'companies');
  registerCRUDEndpoints('allowance_rates', 'allowance_rates');
  registerCRUDEndpoints('trip_requests', 'trip_requests');
  registerCRUDEndpoints('trip_routes', 'trip_routes');
  registerCRUDEndpoints('trip_expenses', 'trip_expenses');
  registerCRUDEndpoints('trip_calculations', 'trip_calculations');
  registerCRUDEndpoints('activity_logs', 'activity_logs');
  registerCRUDEndpoints('departments', 'departments');

  // Authentication API route
  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
      const employee = await db.get(
        `SELECT id, first_name, last_name, email, system_email, system_password_hash, system_role, is_active, is_supervisor, employee_id
         FROM employees
         WHERE system_access = 1 AND system_email = ?`,
        [email]
      );
      if (!employee) {
        return res.status(401).json({ error: 'Korisnik sa ovom email adresom nije pronađen ili nema pristup sistemu.' });
      }
      if (!employee.is_active) {
        return res.status(401).json({ error: 'Nalog je deaktiviran.' });
      }
      const hashed = hashPassword(password);
      if (employee.system_password_hash !== hashed) {
        return res.status(401).json({ error: 'Uneti podaci za prijavu nisu ispravni (Lozinka nije tačna).' });
      }
      res.json({
        id: employee.id,
        name: `${employee.first_name} ${employee.last_name}`,
        email: employee.system_email || employee.email,
        role: employee.system_role || 'employee',
        employee_id: employee.id
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite development / production static asset handler
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start full-stack server:', err);
});
