/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Employee,
  Vehicle,
  City,
  Route,
  Company,
  AllowanceRate,
  Department
} from '../types';
import { Plus, Edit2, Trash2, Search, Tag, Users, Car, MapPin, Map, Building2, Landmark, Check, X } from 'lucide-react';

interface MasterDataViewProps {
  employees: Employee[];
  vehicles: Vehicle[];
  cities: City[];
  routes: Route[];
  companies: Company[];
  allowanceRates: AllowanceRate[];
  departments?: Department[];
  
  onUpdateEmployees: (data: Employee[]) => void;
  onUpdateVehicles: (data: Vehicle[]) => void;
  onUpdateCities: (data: City[]) => void;
  onUpdateRoutes: (data: Route[]) => void;
  onUpdateCompanies: (data: Company[]) => void;
  onUpdateAllowanceRates: (data: AllowanceRate[]) => void;
  onUpdateDepartments?: (data: Department[]) => void;
  
  addLog: (action: string, tableName: string, recordId: string, recordDisplay: string, oldVal?: any, newVal?: any) => void;
}

type SubTab = 'employees' | 'vehicles' | 'cities' | 'routes' | 'companies' | 'rates' | 'departments';

export default function MasterDataView({
  employees,
  vehicles,
  cities,
  routes,
  companies,
  allowanceRates,
  departments = [],
  onUpdateEmployees,
  onUpdateVehicles,
  onUpdateCities,
  onUpdateRoutes,
  onUpdateCompanies,
  onUpdateAllowanceRates,
  onUpdateDepartments,
  addLog
}: MasterDataViewProps) {
  const [activeTab, setActiveTab] = useState<SubTab>('employees');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Form states - Employee
  const [empForm, setEmpForm] = useState<Partial<Employee>>({
    first_name: '', last_name: '', employee_id: '', department: '', position: '', bank_account: '', phone: '', email: '', address: '', city: '', is_active: true, system_access: false, system_email: '', system_role: 'employee'
  });
  // Form states - Vehicle
  const [vehForm, setVehForm] = useState<Partial<Vehicle>>({
    brand: '', model: '', license_plate: '', year: 2020, fuel_type: 'dizel', fuel_consumption: 6, initial_odometer: 100000, current_odometer: 100000, is_owned: true, lease_company: '', insurance_expiry: '', is_active: true
  });
  // Form states - City
  const [cityForm, setCityForm] = useState<Partial<City>>({
    name: '', postal_code: '', country: 'Srbija', region: '', is_active: true
  });
  // Form states - Route
  const [routeForm, setRouteForm] = useState<Partial<Route>>({
    departure_city_id: '', arrival_city_id: '', distance_km: 100, estimated_travel_time: 1.5, route_description: '', is_active: true
  });
  // Form states - Company
  const [compForm, setCompForm] = useState<Partial<Company>>({
    name: '', pib: '', address: '', city: '', phone: '', email: '', contact_person: '', is_partner: false, is_active: true
  });
  // Form states - AllowanceRate
  const [rateForm, setRateForm] = useState<Partial<AllowanceRate>>({
    country: 'Srbija', currency: 'RSD', daily_allowance: 3000, accommodation_allowance: 0, valid_from: '', is_active: true
  });
  // Form states - Department
  const [depForm, setDepForm] = useState<Partial<Department>>({
    name: '', address: '', is_active: true
  });

  // Open modal for adding
  const handleAddClick = () => {
    setEditId(null);
    if (activeTab === 'employees') {
      setEmpForm({ first_name: '', last_name: '', employee_id: '', department: 'Sektor Prodaje', position: '', bank_account: '', phone: '', email: '', address: '', city: '', is_active: true, system_access: false, system_email: '', system_role: 'employee' });
    } else if (activeTab === 'vehicles') {
      setVehForm({ brand: '', model: '', license_plate: '', year: 2022, fuel_type: 'dizel', fuel_consumption: 5.5, initial_odometer: 0, current_odometer: 0, is_owned: true, lease_company: '', insurance_expiry: new Date().toISOString().split('T')[0], is_active: true });
    } else if (activeTab === 'cities') {
      setCityForm({ name: '', postal_code: '', country: 'Srbija', region: '', is_active: true });
    } else if (activeTab === 'routes') {
      setRouteForm({ departure_city_id: cities[0]?.id || '', arrival_city_id: cities[1]?.id || '', distance_km: 100, estimated_travel_time: 1.5, route_description: '', is_active: true });
    } else if (activeTab === 'companies') {
      setCompForm({ name: '', pib: '', address: '', city: '', phone: '', email: '', contact_person: '', is_partner: false, is_active: true });
    } else if (activeTab === 'rates') {
      setRateForm({ country: '', currency: 'RSD', daily_allowance: 3000, accommodation_allowance: 8000, valid_from: new Date().toISOString().split('T')[0], is_active: true });
    } else if (activeTab === 'departments') {
      setDepForm({ name: '', address: '', is_active: true });
    }
    setShowModal(true);
  };

  // Open modal for editing
  const handleEditClick = (id: string) => {
    setEditId(id);
    if (activeTab === 'employees') {
      const item = employees.find(e => e.id === id);
      if (item) setEmpForm({ ...item, system_access: item.system_access || false, system_email: item.system_email || '', system_role: item.system_role || 'employee' });
    } else if (activeTab === 'vehicles') {
      const item = vehicles.find(v => v.id === id);
      if (item) setVehForm({ ...item });
    } else if (activeTab === 'cities') {
      const item = cities.find(c => c.id === id);
      if (item) setCityForm({ ...item });
    } else if (activeTab === 'routes') {
      const item = routes.find(r => r.id === id);
      if (item) setRouteForm({ ...item });
    } else if (activeTab === 'companies') {
      const item = companies.find(c => c.id === id);
      if (item) setCompForm({ ...item });
    } else if (activeTab === 'rates') {
      const item = allowanceRates.find(r => r.id === id);
      if (item) setRateForm({ ...item });
    } else if (activeTab === 'departments') {
      const item = departments.find(d => d.id === id);
      if (item) setDepForm({ ...item });
    }
    setShowModal(true);
  };

  // Delete handler
  const handleDeleteClick = (id: string, name: string) => {
    if (!window.confirm(`Da li ste sigurni da Å¾elite da obriÅ¡ete zapis "${name}"?`)) return;

    if (activeTab === 'employees') {
      const updated = employees.filter(e => e.id !== id);
      onUpdateEmployees(updated);
      addLog('obrisan', 'employees', id, name);
    } else if (activeTab === 'vehicles') {
      const updated = vehicles.filter(v => v.id !== id);
      onUpdateVehicles(updated);
      addLog('obrisan', 'vehicles', id, name);
    } else if (activeTab === 'cities') {
      const updated = cities.filter(c => c.id !== id);
      onUpdateCities(updated);
      addLog('obrisan', 'cities', id, name);
    } else if (activeTab === 'routes') {
      const updated = routes.filter(r => r.id !== id);
      onUpdateRoutes(updated);
      addLog('obrisan', 'routes', id, `Relacija ${id}`);
    } else if (activeTab === 'companies') {
      const updated = companies.filter(c => c.id !== id);
      onUpdateCompanies(updated);
      addLog('obrisan', 'companies', id, name);
    } else if (activeTab === 'rates') {
      const updated = allowanceRates.filter(r => r.id !== id);
      onUpdateAllowanceRates(updated);
      addLog('obrisan', 'allowance_rates', id, name);
    } else if (activeTab === 'departments') {
      const updated = departments.filter(d => d.id !== id);
      onUpdateDepartments?.(updated);
      addLog('obrisan', 'departments', id, name);
    }
  };

  const toggleSupervisorRole = (employeeId: string) => {
    const employee = employees.find((item) => item.id === employeeId);
    if (!employee) return;

    const updatedEmployees = employees.map((item) =>
      item.id === employeeId ? { ...item, is_supervisor: !item.is_supervisor } : item
    );

    onUpdateEmployees(updatedEmployees);
    addLog(
      'izmenjen',
      'employees',
      employeeId,
      `${employee.first_name} ${employee.last_name}`,
      { is_supervisor: employee.is_supervisor },
      { is_supervisor: !employee.is_supervisor }
    );
  };

  // Submit form
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const id = editId || `item-${Date.now()}`;
    const action = editId ? 'izmenjen' : 'kreiran';

    if (activeTab === 'employees') {
      const payload = { id, ...empForm } as Employee;
      let updatedList;
      if (editId) {
        updatedList = employees.map(e => e.id === editId ? payload : e);
      } else {
        updatedList = [...employees, payload];
      }
      onUpdateEmployees(updatedList);
      addLog(action, 'employees', id, `${payload.first_name} ${payload.last_name}`);
    } else if (activeTab === 'vehicles') {
      const payload = { id, ...vehForm } as Vehicle;
      // sync current odometer with initial if creating
      if (!editId) {
        payload.current_odometer = payload.initial_odometer;
      }
      let updatedList;
      if (editId) {
        updatedList = vehicles.map(v => v.id === editId ? payload : v);
      } else {
        updatedList = [...vehicles, payload];
      }
      onUpdateVehicles(updatedList);
      addLog(action, 'vehicles', id, `${payload.brand} ${payload.model} (${payload.license_plate})`);
    } else if (activeTab === 'cities') {
      const payload = { id, ...cityForm } as City;
      let updatedList;
      if (editId) {
        updatedList = cities.map(c => c.id === editId ? payload : c);
      } else {
        updatedList = [...cities, payload];
      }
      onUpdateCities(updatedList);
      addLog(action, 'cities', id, payload.name);
    } else if (activeTab === 'routes') {
      const payload = { id, ...routeForm } as Route;
      let updatedList;
      if (editId) {
        updatedList = routes.map(r => r.id === editId ? payload : r);
      } else {
        updatedList = [...routes, payload];
      }
      onUpdateRoutes(updatedList);
      const depCity = cities.find(c => c.id === payload.departure_city_id)?.name || 'Nepoznato';
      const arrCity = cities.find(c => c.id === payload.arrival_city_id)?.name || 'Nepoznato';
      addLog(action, 'routes', id, `${depCity} - ${arrCity}`);
    } else if (activeTab === 'companies') {
      const payload = { id, ...compForm } as Company;
      let updatedList;
      if (editId) {
        updatedList = companies.map(c => c.id === editId ? payload : c);
      } else {
        updatedList = [...companies, payload];
      }
      onUpdateCompanies(updatedList);
      addLog(action, 'companies', id, payload.name);
    } else if (activeTab === 'rates') {
      const payload = { id, ...rateForm } as AllowanceRate;
      let updatedList;
      if (editId) {
        updatedList = allowanceRates.map(r => r.id === editId ? payload : r);
      } else {
        updatedList = [...allowanceRates, payload];
      }
      onUpdateAllowanceRates(updatedList);
      addLog(action, 'allowance_rates', id, `${payload.country} (${payload.daily_allowance} ${payload.currency})`);
    } else if (activeTab === 'departments') {
      const payload = { id, ...depForm } as Department;
      let updatedList;
      if (editId) {
        updatedList = departments.map(d => d.id === editId ? payload : d);
      } else {
        updatedList = [...departments, payload];
      }
      onUpdateDepartments?.(updatedList);
      addLog(action, 'departments', id, payload.name);
    }

    setShowModal(false);
  };

  // Filter items based on search term
  const filteredEmployees = employees.filter(e => 
    `${e.first_name} ${e.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.employee_id.includes(searchTerm) ||
    e.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredVehicles = vehicles.filter(v => 
    `${v.brand} ${v.model}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.license_plate.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCities = cities.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.postal_code.includes(searchTerm)
  );

  const filteredRoutes = routes.filter(r => {
    const dep = cities.find(c => c.id === r.departure_city_id)?.name || '';
    const arr = cities.find(c => c.id === r.arrival_city_id)?.name || '';
    return dep.toLowerCase().includes(searchTerm.toLowerCase()) || arr.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const filteredCompanies = companies.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.pib.includes(searchTerm)
  );

  const filteredRates = allowanceRates.filter(r => 
    r.country.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDepartments = departments.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-gray-100 text-gray-800 font-sans text-xs animate-fade-in" id="master-data-container">
      {/* Action Toolbar / Ribbon */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 bg-white border-b border-gray-200 gap-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Tag className="w-5 h-5 text-gray-500" />
          <div>
            <h2 className="text-base font-bold text-gray-900 tracking-tight uppercase">Å IFARNICI SISTEMA (Sistemski Registri)</h2>
            <p className="text-[10px] text-gray-400 font-semibold mt-0.5">UPRAVLJANJE OSNOVNIM PODACIMA, VOZILIMA, RELACIJAMA I STOPAMA DNEVNICA</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* Quick search input */}
          <div className="relative flex-1 md:flex-initial">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              id="master-search-input"
              placeholder="Pretraga zapisa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-2.5 py-1.5 w-full md:w-60 text-xs bg-gray-50 border border-gray-200 rounded-sm focus:outline-hidden"
            />
          </div>
          
          <button
              onClick={handleAddClick}
              id="btn-add-record"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-sm shadow-xs transition-colors cursor-pointer uppercase"
          >
            <Plus className="w-4 h-4" />
            Novi zapis
          </button>
        </div>
      </div>

      {/* Register Categories Selector (Sub Tabs) */}
      <div className="flex overflow-x-auto bg-gray-100 border-b border-gray-200 px-4 py-2 gap-1.5">
        {[
          { key: 'employees', label: 'Zaposleni', icon: Users },
          { key: 'departments', label: 'Odeljenja / Filijale', icon: Landmark },
          { key: 'vehicles', label: 'Vozna Sredstva', icon: Car },
          { key: 'cities', label: 'Gradovi i Mesta', icon: MapPin },
          { key: 'routes', label: 'SluÅ¾bene Relacije', icon: Map },
          { key: 'rates', label: 'DnevniÄke Stope', icon: Landmark },
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key as SubTab);
                setSearchTerm('');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm border transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                  : 'bg-transparent border-transparent text-gray-600 hover:bg-gray-200/80 hover:text-gray-900'
              }`}
            >
              <IconComp className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Grid Workdesk */}
      <div className="flex-1 p-6 overflow-auto bg-gray-100" id="master-grid-workspace">
        <div className="bg-white rounded-sm border border-gray-200 shadow-sm overflow-hidden">
          
          {/* 1. EMPLOYEES REGISTER */}
          {activeTab === 'employees' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">Ime i Prezime</th>
                    <th className="p-3">JMBG / MatiÄni broj</th>
                    <th className="p-3">Odeljenje</th>
                    <th className="p-3">Radno Mesto</th>
                    <th className="p-3 text-center">Rukovodilac</th>
                    <th className="p-3">Bankovni RaÄun</th>
                    <th className="p-3">Telefon / Email</th>
                    <th className="p-3">Adresa</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih zaposlenih lica u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="p-3 font-bold text-gray-950">{emp.first_name} {emp.last_name}</td>
                        <td className="p-3 font-mono text-gray-700">{emp.employee_id}</td>
                        <td className="p-3"><span className="px-2 py-0.5 bg-gray-100 rounded-xs text-gray-700 font-semibold border border-gray-200 text-[10px]">{emp.department}</span></td>
                        <td className="p-3 text-gray-500 font-semibold">{emp.position}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            emp.is_supervisor ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-gray-100 text-gray-500 border border-gray-200'
                          }`}>
                            {emp.is_supervisor ? 'Da' : 'Ne'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-gray-650">{emp.bank_account}</td>
                        <td className="p-3">
                          <div className="text-gray-800 font-medium">{emp.phone}</div>
                          <div className="text-gray-400 text-[10px] font-semibold">{emp.email}</div>
                        </td>
                        <td className="p-3 text-gray-500">{emp.address}, {emp.city}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            emp.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {emp.is_active ? 'Aktivno' : 'Pasivno'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(emp.id)}
                              className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                              title="Izmeni podatke zaposlenog"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => toggleSupervisorRole(emp.id)}
                              className={`px-2 py-1 rounded-xs text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                                emp.is_supervisor
                                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                              }`}
                              title="Dodeli ili ukloni ulogu rukovodioca"
                            >
                              {emp.is_supervisor ? 'Ukloni ulogu' : 'Postavi rukovodioca'}
                            </button>
                            <button
                              onClick={() => handleDeleteClick(emp.id, `${emp.first_name} ${emp.last_name}`)}
                              className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                              title="Izbriši zaposlenog"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ODELJENJA REGISTER */}
          {activeTab === 'departments' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">Naziv Odeljenja</th>
                    <th className="p-3">Adresa Odeljenja (SediÅ¡te)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredDepartments.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih odeljenja u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredDepartments.map((dep) => (
                      <tr key={dep.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="p-3 font-bold text-gray-950">{dep.name}</td>
                        <td className="p-3 text-gray-600 font-medium">{dep.address}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            dep.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {dep.is_active ? 'Aktivno' : 'Pasivno'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(dep.id)}
                              className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                              title="Izmeni podatke odeljenja"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(dep.id, dep.name)}
                              className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                              title="IzbriÅ¡i odeljenje"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 2. VEHICLES REGISTER */}
          {activeTab === 'vehicles' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">Marka i Model</th>
                    <th className="p-3">Registarska Oznaka</th>
                    <th className="p-3">GodiÅ¡te</th>
                    <th className="p-3">Gorivo</th>
                    <th className="p-3 text-right">PotroÅ¡nja (l/100km)</th>
                    <th className="p-3 text-right">PoÄetna Km</th>
                    <th className="p-3 text-right">Trenutna Km</th>
                    <th className="p-3 text-right">Predjeno (km)</th>
                    <th className="p-3">VlasniÅ¡tvo</th>
                    <th className="p-3">Istek osiguranja</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredVehicles.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih vozila u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredVehicles.map((v) => (
                      <tr key={v.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="p-3 font-bold text-gray-950">{v.brand} {v.model}</td>
                        <td className="p-3"><span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded-sm font-mono text-blue-800 font-bold text-[10px]">{v.license_plate}</span></td>
                        <td className="p-3 text-gray-500 font-semibold">{v.year}</td>
                        <td className="p-3 text-gray-500 font-semibold capitalize">{v.fuel_type}</td>
                        <td className="p-3 text-right text-gray-700 font-mono font-medium">{v.fuel_consumption.toFixed(1)}</td>
                        <td className="p-3 text-right text-gray-500 font-mono">{v.initial_odometer.toLocaleString()} km</td>
                        <td className="p-3 text-right font-bold text-gray-950 font-mono">{v.current_odometer.toLocaleString()} km</td>
                        <td className="p-3 text-right text-gray-500 font-mono">{(v.current_odometer - v.initial_odometer).toLocaleString()} km</td>
                        <td className="p-3 text-gray-700 font-medium">
                          {v.is_owned ? (
                            <span className="text-emerald-700 font-bold">Sopstveno</span>
                          ) : (
                            <span className="text-amber-700 font-bold" title={v.lease_company}>Lizing ({v.lease_company?.split(' ')[0]})</span>
                          )}
                        </td>
                        <td className="p-3 font-mono text-gray-500">{v.insurance_expiry || '/'}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            v.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {v.is_active ? 'Aktivno' : 'Pasivno'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(v.id)}
                              className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                              title="Izmeni podatke o vozilu"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(v.id, `${v.brand} ${v.model} (${v.license_plate})`)}
                              className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                              title="IzbriÅ¡i vozilo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. CITIES REGISTER */}
          {activeTab === 'cities' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">Naziv Mesta / Grada</th>
                    <th className="p-3">PoÅ¡tanski Broj</th>
                    <th className="p-3">DrÅ¾ava</th>
                    <th className="p-3">Region / Okrug</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCities.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih gradova u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredCities.map((city) => (
                      <tr key={city.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="p-3 font-bold text-gray-950">{city.name}</td>
                        <td className="p-3 font-mono text-gray-700">{city.postal_code}</td>
                        <td className="p-3 text-gray-500 font-semibold">{city.country}</td>
                        <td className="p-3 text-gray-500">{city.region || '/'}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            city.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {city.is_active ? 'Aktivno' : 'Pasivno'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(city.id)}
                              className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                              title="Izmeni grad"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(city.id, city.name)}
                              className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                              title="IzbriÅ¡i grad"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. ROUTES REGISTER */}
          {activeTab === 'routes' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">Mesto Polaska</th>
                    <th className="p-3">Mesto Dolaska</th>
                    <th className="p-3 text-right">Udaljenost (km)</th>
                    <th className="p-3 text-right">Procenjeno vreme (sati)</th>
                    <th className="p-3">Detaljan Opis Relacije</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRoutes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih sluÅ¾benih relacija u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredRoutes.map((rt) => {
                      const dep = cities.find(c => c.id === rt.departure_city_id)?.name || 'Nepoznato';
                      const arr = cities.find(c => c.id === rt.arrival_city_id)?.name || 'Nepoznato';
                      return (
                        <tr key={rt.id} className="hover:bg-blue-50/55 transition-colors cursor-pointer">
                          <td className="p-3 font-bold text-gray-950">{dep}</td>
                          <td className="p-3 font-bold text-gray-950">{arr}</td>
                          <td className="p-3 text-right font-mono font-bold text-gray-900">{rt.distance_km} km</td>
                          <td className="p-3 text-right font-mono text-gray-500 font-semibold">{rt.estimated_travel_time.toFixed(1)} h</td>
                          <td className="p-3 text-gray-500 italic max-w-xs truncate" title={rt.route_description}>{rt.route_description || 'Nema opisa'}</td>
                          <td className="p-3 text-center">
                            <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                              rt.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                            }`}>
                              {rt.is_active ? 'Aktivno' : 'Pasivno'}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => handleEditClick(rt.id)}
                                className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                                title="Izmeni relaciju"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(rt.id, `${dep} - ${arr}`)}
                                className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                                title="IzbriÅ¡i relaciju"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. COMPANIES REGISTER */}
          {activeTab === 'companies' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">Naziv Firme</th>
                    <th className="p-3">PIB</th>
                    <th className="p-3">Adresa i Grad</th>
                    <th className="p-3">Kontakt Osoba</th>
                    <th className="p-3">Telefon / Email</th>
                    <th className="p-3 text-center">StrateÅ¡ki Partner</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCompanies.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih kompanija u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredCompanies.map((c) => (
                      <tr key={c.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="p-3 font-bold text-gray-950">{c.name}</td>
                        <td className="p-3 font-mono text-gray-700 font-semibold">{c.pib}</td>
                        <td className="p-3 text-gray-500 font-semibold">{c.address}, {c.city}</td>
                        <td className="p-3 text-gray-800 font-bold">{c.contact_person}</td>
                        <td className="p-3 text-gray-600">
                          <div className="font-medium">{c.phone}</div>
                          <div className="text-[10px] text-gray-400 font-semibold">{c.email}</div>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            c.is_partner ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {c.is_partner ? 'Partner' : 'Standard'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            c.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {c.is_active ? 'Aktivno' : 'Pasivno'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(c.id)}
                              className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                              title="Izmeni podatke firme"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(c.id, c.name)}
                              className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                              title="IzbriÅ¡i firmu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 6. ALLOWANCE RATES REGISTER */}
          {activeTab === 'rates' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="p-3">DrÅ¾ava</th>
                    <th className="p-3">Valuta</th>
                    <th className="p-3 text-right font-mono">Iznos Dnevnice</th>
                    <th className="p-3 text-right font-mono">Priznati SmeÅ¡taj (Max)</th>
                    <th className="p-3 font-mono">VaÅ¾i od</th>
                    <th className="p-3 text-center font-bold">Status</th>
                    <th className="p-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-400 font-medium italic">
                        Nema pronaÄ‘enih dnevnica u registru.
                      </td>
                    </tr>
                  ) : (
                    filteredRates.map((r) => (
                      <tr key={r.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="p-3 font-bold text-gray-950">{r.country}</td>
                        <td className="p-3 font-mono text-gray-700 font-bold">{r.currency}</td>
                        <td className="p-3 text-right font-mono font-bold text-blue-700 bg-blue-50/20">{r.daily_allowance.toLocaleString()} {r.currency}</td>
                        <td className="p-3 text-right font-mono text-gray-600 font-medium">
                          {r.accommodation_allowance ? `${r.accommodation_allowance.toLocaleString()} ${r.currency}` : 'Po raÄunu'}
                        </td>
                        <td className="p-3 font-mono text-gray-600">{r.valid_from}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[9px] font-bold uppercase ${
                            r.is_active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {r.is_active ? 'Aktivna' : 'Pasivna'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(r.id)}
                              className="p-1 hover:bg-gray-100 rounded-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                              title="Izmeni stope"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(r.id, `${r.country} Rate`)}
                              className="p-1 hover:bg-red-50 rounded-xs text-gray-400 hover:text-red-700 transition-colors cursor-pointer"
                              title="IzbriÅ¡i stope"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

        </div>
      </div>

      {/* DETAILED CRUD EDIT/ADD MODAL DIALOG */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-sm border border-gray-200 shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gray-50 rounded-t-sm">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                {editId ? 'Izmena Zapisa' : 'Kreiranje Novog Zapisa'} â€” {
                  activeTab === 'employees' ? 'Zaposleni' :
                  activeTab === 'vehicles' ? 'Vozilo' :
                  activeTab === 'cities' ? 'Grad / Mesto' :
                  activeTab === 'routes' ? 'SluÅ¾bena Relacija' :
                  activeTab === 'companies' ? 'Klijent Firma' : 'DnevniÄka Stopa'
                }
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-sm hover:bg-gray-150">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* EMPLOYEE FORM FIELDS */}
              {activeTab === 'employees' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Ime *</label>
                    <input
                      type="text"
                      required
                      value={empForm.first_name || ''}
                      onChange={(e) => setEmpForm({...empForm, first_name: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Prezime *</label>
                    <input
                      type="text"
                      required
                      value={empForm.last_name || ''}
                      onChange={(e) => setEmpForm({...empForm, last_name: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">JMBG (MatiÄni broj) *</label>
                    <input
                      type="text"
                      required
                      maxLength={13}
                      value={empForm.employee_id || ''}
                      onChange={(e) => setEmpForm({...empForm, employee_id: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Odeljenje *</label>
                    <select
                      value={empForm.department || ''}
                      onChange={(e) => setEmpForm({...empForm, department: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    >
                      {departments.map((dep) => (
                        <option key={dep.id} value={dep.name}>{dep.name}</option>
                      ))}
                      <option value="Sektor Prodaje">Sektor Prodaje</option>
                      <option value="TehniÄka PodrÅ¡ka">TehniÄka PodrÅ¡ka</option>
                      <option value="Sektor Nabavke">Sektor Nabavke</option>
                      <option value="Sektor Logistike">Sektor Logistike</option>
                      <option value="Uprava i Administracija">Uprava i Administracija</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Radno Mesto *</label>
                    <input
                      type="text"
                      required
                      value={empForm.position || ''}
                      onChange={(e) => setEmpForm({...empForm, position: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bankovni tekuÄ‡i raÄun *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. 160-XXXXXXXX-XX"
                      value={empForm.bank_account || ''}
                      onChange={(e) => setEmpForm({...empForm, bank_account: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kontakt Telefon *</label>
                    <input
                      type="text"
                      required
                      value={empForm.phone || ''}
                      onChange={(e) => setEmpForm({...empForm, phone: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">E-mail adresa *</label>
                    <input
                      type="email"
                      required
                      value={empForm.email || ''}
                      onChange={(e) => setEmpForm({...empForm, email: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">KuÄ‡na Adresa *</label>
                    <input
                      type="text"
                      required
                      value={empForm.address || ''}
                      onChange={(e) => setEmpForm({...empForm, address: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grad stanovanja *</label>
                    <input
                      type="text"
                      required
                      value={empForm.city || ''}
                      onChange={(e) => setEmpForm({...empForm, city: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                    <div className="col-span-2 flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!!empForm.system_access}
                        onChange={(e) => setEmpForm({...empForm, system_access: e.target.checked})}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label className="text-[11px] font-semibold text-slate-700">Ima pristup sistemu</label>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email za prijavu</label>
                      <input
                        type="email"
                        value={empForm.system_email || ''}
                        onChange={(e) => setEmpForm({...empForm, system_email: e.target.value})}
                        disabled={!empForm.system_access}
                        className="w-full border border-slate-200 p-2 rounded-md disabled:bg-slate-100 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Uloga</label>
                      <select
                        value={empForm.system_role || 'employee'}
                        onChange={(e) => setEmpForm({...empForm, system_role: e.target.value as any})}
                        disabled={!empForm.system_access}
                        className="w-full border border-slate-200 p-2 rounded-md bg-white disabled:bg-slate-100 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="employee">employee</option>
                        <option value="admin">admin</option>
                      </select>
                    </div>
                  </div>
                  <div className="col-span-2 flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="emp-active"
                      checked={empForm.is_active}
                      onChange={(e) => setEmpForm({...empForm, is_active: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="emp-active" className="text-[11px] font-semibold text-slate-700">Ovo lice je aktivni zaposleni u firmi</label>
                  </div>
                </div>
              )}

              {/* VEHICLE FORM FIELDS */}
              {activeTab === 'vehicles' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Marka Vozila *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. Å koda, Ford, Fiat"
                      value={vehForm.brand || ''}
                      onChange={(e) => setVehForm({...vehForm, brand: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Model Vozila *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. Octavia, Focus, Panda"
                      value={vehForm.model || ''}
                      onChange={(e) => setVehForm({...vehForm, model: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Registarska Oznaka *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. BG-1234-AA"
                      value={vehForm.license_plate || ''}
                      onChange={(e) => setVehForm({...vehForm, license_plate: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Godina Proizvodnje *</label>
                    <input
                      type="number"
                      required
                      min={1990}
                      max={2027}
                      value={vehForm.year || 2020}
                      onChange={(e) => setVehForm({...vehForm, year: parseInt(e.target.value, 10)})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Vrsta Goriva *</label>
                    <select
                      value={vehForm.fuel_type || 'dizel'}
                      onChange={(e) => setVehForm({...vehForm, fuel_type: e.target.value as any})}
                      className="w-full border border-slate-200 p-2 rounded-md bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="dizel">Dizel</option>
                      <option value="benzin">Benzin</option>
                      <option value="tng">TNG (Plin)</option>
                      <option value="elektricno">ElektriÄno</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">ProseÄna PotroÅ¡nja (l/100km) *</label>
                    <input
                      type="number"
                      required
                      step="0.1"
                      min="1"
                      value={vehForm.fuel_consumption || 6}
                      onChange={(e) => setVehForm({...vehForm, fuel_consumption: parseFloat(e.target.value)})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">PoÄetna kilometraÅ¾a *</label>
                    <input
                      type="number"
                      required
                      disabled={!!editId}
                      value={vehForm.initial_odometer || 0}
                      onChange={(e) => setVehForm({...vehForm, initial_odometer: parseInt(e.target.value, 10)})}
                      className="w-full border border-slate-200 p-2 rounded-md disabled:bg-slate-100 font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Datum isteka osiguranja</label>
                    <input
                      type="date"
                      value={vehForm.insurance_expiry || ''}
                      onChange={(e) => setVehForm({...vehForm, insurance_expiry: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2 space-y-2 border-t border-slate-100 pt-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="veh-owned"
                        checked={vehForm.is_owned}
                        onChange={(e) => setVehForm({...vehForm, is_owned: e.target.checked})}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="veh-owned" className="text-[11px] font-semibold text-slate-700">Vozilo je u vlasniÅ¡tvu kompanije (nije lizing)</label>
                    </div>
                    {!vehForm.is_owned && (
                      <div className="pl-6 animate-slide-down">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Lizing kuÄ‡a / Partner *</label>
                        <input
                          type="text"
                          required
                          placeholder="npr. Porsche Mobility d.o.o."
                          value={vehForm.lease_company || ''}
                          onChange={(e) => setVehForm({...vehForm, lease_company: e.target.value})}
                          className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CITY FORM FIELDS */}
              {activeTab === 'cities' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Naziv Grada / Mesta *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. KruÅ¡evac"
                      value={cityForm.name || ''}
                      onChange={(e) => setCityForm({...cityForm, name: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">PoÅ¡tanski Broj *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. 37000"
                      value={cityForm.postal_code || ''}
                      onChange={(e) => setCityForm({...cityForm, postal_code: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">DrÅ¾ava *</label>
                    <input
                      type="text"
                      required
                      value={cityForm.country || 'Srbija'}
                      onChange={(e) => setCityForm({...cityForm, country: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Region / Upravni Okrug</label>
                    <input
                      type="text"
                      placeholder="npr. Å umadijski okrug"
                      value={cityForm.region || ''}
                      onChange={(e) => setCityForm({...cityForm, region: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* ROUTE FORM FIELDS */}
              {activeTab === 'routes' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mesto Polaska *</label>
                    <select
                      value={routeForm.departure_city_id || ''}
                      onChange={(e) => setRouteForm({...routeForm, departure_city_id: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    >
                      {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mesto Dolaska *</label>
                    <select
                      value={routeForm.arrival_city_id || ''}
                      onChange={(e) => setRouteForm({...routeForm, arrival_city_id: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    >
                      {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Udaljenost (KM) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={routeForm.distance_km || 100}
                      onChange={(e) => setRouteForm({...routeForm, distance_km: parseInt(e.target.value, 10)})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Procenjeno vreme puta (Sati)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      min={0.1}
                      value={routeForm.estimated_travel_time || 1.5}
                      onChange={(e) => setRouteForm({...routeForm, estimated_travel_time: parseFloat(e.target.value)})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Opis trase sluÅ¾benog puta</label>
                    <textarea
                      rows={3}
                      placeholder="npr. Auto-putem E-75..."
                      value={routeForm.route_description || ''}
                      onChange={(e) => setRouteForm({...routeForm, route_description: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* COMPANY FORM FIELDS */}
              {activeTab === 'companies' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Naziv Klijentske Firme *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. NIS a.d."
                      value={compForm.name || ''}
                      onChange={(e) => setCompForm({...compForm, name: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">PIB (Poreski Identifikacioni Broj) *</label>
                    <input
                      type="text"
                      required
                      maxLength={9}
                      placeholder="npr. 104052309"
                      value={compForm.pib || ''}
                      onChange={(e) => setCompForm({...compForm, pib: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kontakt Osoba *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ime i prezime"
                      value={compForm.contact_person || ''}
                      onChange={(e) => setCompForm({...compForm, contact_person: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kontakt Telefon *</label>
                    <input
                      type="text"
                      required
                      value={compForm.phone || ''}
                      onChange={(e) => setCompForm({...compForm, phone: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">E-mail adresa *</label>
                    <input
                      type="email"
                      required
                      value={compForm.email || ''}
                      onChange={(e) => setCompForm({...compForm, email: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">SediÅ¡te (Adresa) *</label>
                    <input
                      type="text"
                      required
                      value={compForm.address || ''}
                      onChange={(e) => setCompForm({...compForm, address: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">SediÅ¡te (Grad) *</label>
                    <input
                      type="text"
                      required
                      value={compForm.city || ''}
                      onChange={(e) => setCompForm({...compForm, city: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2 flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="comp-partner"
                      checked={compForm.is_partner}
                      onChange={(e) => setCompForm({...compForm, is_partner: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="comp-partner" className="text-[11px] font-semibold text-slate-700">OznaÄiti kao stalnog strateÅ¡kog partnera kompanije</label>
                  </div>
                </div>
              )}

              {/* ALLOWANCE RATES FORM FIELDS */}
              {activeTab === 'rates' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">DrÅ¾ava vaÅ¾enja *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. Srbija, NemaÄka"
                      value={rateForm.country || ''}
                      onChange={(e) => setRateForm({...rateForm, country: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Valuta *</label>
                    <input
                      type="text"
                      required
                      maxLength={3}
                      placeholder="npr. RSD, EUR, USD"
                      value={rateForm.currency || 'RSD'}
                      onChange={(e) => setRateForm({...rateForm, currency: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono uppercase focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Iznos Dnevnice *</label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={rateForm.daily_allowance || 3000}
                      onChange={(e) => setRateForm({...rateForm, daily_allowance: parseInt(e.target.value, 10)})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Maksimalan iznos smeÅ¡taja</label>
                    <input
                      type="number"
                      placeholder="Opciono"
                      value={rateForm.accommodation_allowance || ''}
                      onChange={(e) => setRateForm({...rateForm, accommodation_allowance: e.target.value ? parseInt(e.target.value, 10) : undefined})}
                      className="w-full border border-slate-200 p-2 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">VaÅ¾i od datuma *</label>
                    <input
                      type="date"
                      required
                      value={rateForm.valid_from || ''}
                      onChange={(e) => setRateForm({...rateForm, valid_from: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* DEPARTMENT FORM FIELDS */}
              {activeTab === 'departments' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Naziv Odeljenja / Gradska OpÅ¡tina *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. Lazarevac"
                      value={depForm.name || ''}
                      onChange={(e) => setDepForm({...depForm, name: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Adresa SediÅ¡ta Odeljenja *</label>
                    <input
                      type="text"
                      required
                      placeholder="npr. KaraÄ‘orÄ‘eva 17, Lazarevac"
                      value={depForm.address || ''}
                      onChange={(e) => setDepForm({...depForm, address: e.target.value})}
                      className="w-full border border-slate-200 p-2 rounded-md focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2 flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="dep-active"
                      checked={depForm.is_active}
                      onChange={(e) => setDepForm({...depForm, is_active: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="dep-active" className="text-[11px] font-semibold text-slate-700">Ovo odeljenje je aktivno i moÅ¾e se birati u obrascima</label>
                  </div>
                </div>
              )}


              {/* Modal Actions Footer */}
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 mt-4 text-xs bg-gray-50 p-4 -mx-4 -mb-4 rounded-b-sm">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 border border-gray-200 rounded-sm text-gray-700 bg-white hover:bg-gray-100 font-bold uppercase transition-colors cursor-pointer"
                >
                  OtkaÅ¾i
                </button>
                <button
                  type="submit"
                  id="modal-btn-submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-sm font-bold uppercase tracking-wider transition-colors shadow-xs cursor-pointer"
                >
                  SaÄuvaj zapis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

