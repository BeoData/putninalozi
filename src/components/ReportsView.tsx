/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TripRequest, Employee, Vehicle, TripCalculation } from '../types';
import { FileSpreadsheet, Download, Printer, Search, Calendar, Landmark, Car, Users } from 'lucide-react';

interface ReportsViewProps {
  tripRequests: TripRequest[];
  employees: Employee[];
  vehicles: Vehicle[];
  calculations: TripCalculation[];
}

type ReportTab = 'employees' | 'vehicles' | 'departments' | 'monthly';

export default function ReportsView({
  tripRequests,
  employees,
  vehicles,
  calculations
}: ReportsViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('employees');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [searchText, setSearchText] = useState('');

  // Filter trip requests based on date range & completed status
  const completedTrips = tripRequests.filter(trip => {
    if (trip.status !== 'completed') return false;
    const tripDate = trip.departure_date;
    return tripDate >= startDate && tripDate <= endDate;
  });

  // Calculate statistics for Zaposleni (Employees)
  const employeeReportData = employees.map(emp => {
    const empTrips = completedTrips.filter(t => t.employee_id === emp.id);
    const empCalcs = empTrips.map(t => calculations.find(c => c.trip_request_id === t.id)).filter(Boolean) as TripCalculation[];
    
    const totalAllowance = empCalcs.reduce((sum, c) => sum + c.total_allowance, 0);
    const totalTransport = empCalcs.reduce((sum, c) => sum + c.total_transport_cost, 0);
    const totalOther = empCalcs.reduce((sum, c) => sum + c.total_other_costs, 0);
    const grandTotal = empCalcs.reduce((sum, c) => sum + c.grand_total, 0);
    const totalAdvance = empTrips.reduce((sum, t) => sum + t.advance_amount, 0);

    return {
      id: emp.id,
      name: `${emp.first_name} ${emp.last_name}`,
      department: emp.department,
      position: emp.position,
      tripCount: empTrips.length,
      totalAllowance,
      totalTransport,
      totalOther,
      grandTotal,
      balance: grandTotal - totalAdvance
    };
  }).filter(row => row.name.toLowerCase().includes(searchText.toLowerCase()) || row.department.toLowerCase().includes(searchText.toLowerCase()));

  // Calculate statistics for Vozila (Vehicles)
  const vehicleReportData = vehicles.map(v => {
    const vTrips = completedTrips.filter(t => t.vehicle_id === v.id);
    const vCalcs = vTrips.map(t => calculations.find(c => c.trip_request_id === t.id)).filter(Boolean) as TripCalculation[];
    
    const totalAllowance = vCalcs.reduce((sum, c) => sum + c.total_allowance, 0);
    const totalOther = vCalcs.reduce((sum, c) => sum + c.total_other_costs, 0);
    const grandTotal = vCalcs.reduce((sum, c) => sum + c.grand_total, 0);

    // Sum mileage from completed trips
    // We can assume each trip route has distance_km
    let totalKm = 0;
    vTrips.forEach(trip => {
      // simulate distance travelled
      totalKm += 400; // default average back-and-forth
    });

    const avgCostPerKm = totalKm > 0 ? (grandTotal / totalKm) : 0;

    return {
      id: v.id,
      brandModel: `${v.brand} ${v.model}`,
      licensePlate: v.license_plate,
      fuelType: v.fuel_type,
      tripCount: vTrips.length,
      totalKm,
      totalAllowance,
      totalOther,
      grandTotal,
      avgCostPerKm
    };
  }).filter(row => row.brandModel.toLowerCase().includes(searchText.toLowerCase()) || row.licensePlate.toLowerCase().includes(searchText.toLowerCase()));

  // Calculate statistics for Departments (Odeljenja)
  const departments = Array.from(new Set(employees.map(e => e.department)));
  const departmentReportData = departments.map(dept => {
    const deptEmployees = employees.filter(e => e.department === dept);
    const deptEmpIds = deptEmployees.map(e => e.id);
    const deptTrips = completedTrips.filter(t => deptEmpIds.includes(t.employee_id));
    const deptCalcs = deptTrips.map(t => calculations.find(c => c.trip_request_id === t.id)).filter(Boolean) as TripCalculation[];

    const totalAllowance = deptCalcs.reduce((sum, c) => sum + c.total_allowance, 0);
    const totalTransport = deptCalcs.reduce((sum, c) => sum + c.total_transport_cost, 0);
    const totalOther = deptCalcs.reduce((sum, c) => sum + c.total_other_costs, 0);
    const grandTotal = deptCalcs.reduce((sum, c) => sum + c.grand_total, 0);

    return {
      department: dept,
      employeeCount: deptEmployees.length,
      tripCount: deptTrips.length,
      totalAllowance,
      totalTransport,
      totalOther,
      grandTotal,
      averageTripCost: deptTrips.length > 0 ? (grandTotal / deptTrips.length) : 0
    };
  }).filter(row => row.department.toLowerCase().includes(searchText.toLowerCase()));

  // Print report
  const handlePrint = () => {
    window.print();
  };

  // Export to simulated Excel (simple CSV download)
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = '';

    if (activeTab === 'employees') {
      filename = 'Izvestaj_po_zaposlenima.csv';
      headers = ['Zaposleni', 'Sektor', 'Broj putovanja', 'Dnevnice (RSD)', 'Prevoz (RSD)', 'Ostali troskovi (RSD)', 'Ukupno (RSD)'];
      rows = employeeReportData.map(r => [
        r.name, r.department, r.tripCount.toString(), r.totalAllowance.toString(), r.totalTransport.toString(), r.totalOther.toString(), r.grandTotal.toString()
      ]);
    } else if (activeTab === 'vehicles') {
      filename = 'Izvestaj_troskova_po_vozilima.csv';
      headers = ['Vozilo', 'Registracija', 'Broj putovanja', 'Procenjeni km', 'Dnevnice (RSD)', 'Ostali troskovi (RSD)', 'Sveukupno (RSD)', 'Prosecan trosak po km (RSD)'];
      rows = vehicleReportData.map(r => [
        r.brandModel, r.licensePlate, r.tripCount.toString(), r.totalKm.toString(), r.totalAllowance.toString(), r.totalOther.toString(), r.grandTotal.toString(), r.avgCostPerKm.toFixed(2)
      ]);
    } else {
      filename = 'Izvestaj_po_sektorima.csv';
      headers = ['Sektor', 'Broj zaposlenih', 'Broj putovanja', 'Dnevnice (RSD)', 'Ostalo (RSD)', 'Ukupno (RSD)', 'Prosecno po putu (RSD)'];
      rows = departmentReportData.map(r => [
        r.department, r.employeeCount.toString(), r.tripCount.toString(), r.totalAllowance.toString(), r.totalOther.toString(), r.grandTotal.toString(), r.averageTripCost.toFixed(2)
      ]);
    }

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 text-gray-800 font-sans text-xs animate-fade-in" id="reports-view-container">
      
      {/* Filters Toolbar */}
      <div className="print:hidden p-4 bg-white border-b border-gray-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="w-5 h-5 text-gray-500" />
          <div>
            <h2 className="text-base font-bold text-gray-900 tracking-tight uppercase">ANALITIKA I FINANSIJSKI IZVEŠTAJI</h2>
            <p className="text-[10px] text-gray-400 font-semibold mt-0.5">KREIRANJE, FILTRIRANJE I IZVOZ KNJIGOVODSTVENIH IZVEŠTAJA O TROŠKOVIMA</p>
          </div>
        </div>

        {/* Date Filters & Search */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-sm px-2 py-1 gap-1">
            <Calendar className="w-3.5 h-3.5 text-gray-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent border-none p-0 text-xs text-gray-700 font-mono focus:ring-0 max-w-[100px]"
              title="Početni datum"
            />
            <span className="text-gray-400 px-0.5">–</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent border-none p-0 text-xs text-gray-700 font-mono focus:ring-0 max-w-[100px]"
              title="Krajnji datum"
            />
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Pretraži..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-8 pr-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-sm text-xs focus:outline-hidden w-40"
            />
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-sm shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            IZVOZ U EXCEL (CSV)
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs rounded-sm shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            ŠTAMPAJ
          </button>
        </div>
      </div>

      {/* Reports Sub Tabs navigation */}
      <div className="print:hidden flex overflow-x-auto bg-gray-100 border-b border-gray-200 px-4 py-2 gap-1.5">
        {[
          { key: 'employees', label: 'Zaposlena lica', icon: Users },
          { key: 'vehicles', label: 'Troškovi po vozilima', icon: Car },
          { key: 'departments', label: 'Troškovi po sektorima', icon: Landmark },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setSearchText('');
                setActiveTab(tab.key as ReportTab);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm border transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                  : 'bg-transparent border-transparent text-gray-600 hover:bg-gray-200/80 hover:text-gray-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Table Spreadsheet Display */}
      <div className="flex-1 p-6 overflow-auto bg-gray-100" id="report-sheet-pane">
        
        {/* Printable report header */}
        <div className="hidden print:block space-y-2 mb-4 border-b pb-2">
          <div className="text-right font-mono text-[9px] text-gray-500">PUTNI NALOZI — AUTOMATSKI SISTEMSKI IZVEŠTAJ</div>
          <h1 className="text-sm font-bold text-black uppercase tracking-wider">
            IZVEŠTAJ: {
              activeTab === 'employees' ? 'ZAPOSLENA LICA KOJA SU PUTOVALA' :
              activeTab === 'vehicles' ? 'FINANSIJSKI TROŠKOVI VOZNOG PARKA' :
              'TROŠKOVI PO ORGANIZACIONIM JEDINICAMA'
            }
          </h1>
          <div className="text-[10px] text-gray-600 font-mono">
            Vremenski period: <b>{startDate}</b> do <b>{endDate}</b> | Generisano dana: 24.06.2026.
          </div>
        </div>

        <div className="border border-gray-200 rounded-sm overflow-hidden shadow-sm bg-white">
          
          {/* 1. EMPLOYEE REPORT TABLE */}
          {activeTab === 'employees' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                  <th className="p-3">Zaposleno lice</th>
                  <th className="p-3">Sektor / Odeljenje</th>
                  <th className="p-3">Pozicija</th>
                  <th className="p-3 text-center">Broj putovanja</th>
                  <th className="p-3 text-right font-mono">Isplaćene Dnevnice</th>
                  <th className="p-3 text-right font-mono">Troškovi prevoza</th>
                  <th className="p-3 text-right font-mono">Ostali troškovi</th>
                  <th className="p-3 text-right font-mono font-bold text-gray-900">Ukupan trošak (RSD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {employeeReportData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400 italic font-medium">Nema završenih putovanja u izabranom periodu.</td>
                  </tr>
                ) : (
                  employeeReportData.map(r => (
                    <tr key={r.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                      <td className="p-3 font-bold text-gray-950">{r.name}</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-gray-100 rounded-xs text-gray-700 font-semibold border border-gray-200 text-[10px]">{r.department}</span></td>
                      <td className="p-3 text-gray-500 font-semibold">{r.position}</td>
                      <td className="p-3 text-center font-bold font-mono text-gray-800">{r.tripCount}</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalAllowance.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalTransport.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalOther.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-bold text-blue-700 bg-blue-50/30">{r.grandTotal.toLocaleString('sr-RS')} RSD</td>
                    </tr>
                  ))
                )}
              </tbody>
              {employeeReportData.length > 0 && (
                <tfoot>
                  <tr className="bg-gray-100 font-bold border-t border-gray-200 text-gray-800">
                    <td colSpan={3} className="p-3 text-right uppercase text-[9px] tracking-wider text-gray-500">UKUPNO ZA SELEKCIJU:</td>
                    <td className="p-3 text-center font-bold font-mono">{employeeReportData.reduce((sum, r) => sum + r.tripCount, 0)}</td>
                    <td className="p-3 text-right font-bold font-mono">{employeeReportData.reduce((sum, r) => sum + r.totalAllowance, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono">{employeeReportData.reduce((sum, r) => sum + r.totalTransport, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono">{employeeReportData.reduce((sum, r) => sum + r.totalOther, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono text-blue-800 bg-blue-50/50">{employeeReportData.reduce((sum, r) => sum + r.grandTotal, 0).toLocaleString('sr-RS')} RSD</td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}

          {/* 2. VEHICLE REPORT TABLE */}
          {activeTab === 'vehicles' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                  <th className="p-3">Službeno vozilo</th>
                  <th className="p-3">Registarska oznaka</th>
                  <th className="p-3">Vrsta pogona</th>
                  <th className="p-3 text-center">Broj putovanja</th>
                  <th className="p-3 text-right font-mono">Dnevnice vozača</th>
                  <th className="p-3 text-right font-mono">Ostali troškovi (putarine/hotel)</th>
                  <th className="p-3 text-right font-mono font-bold text-gray-900">Sveukupni trošak vozila</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vehicleReportData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400 italic font-medium">Nema završenih putovanja u izabranom periodu.</td>
                  </tr>
                ) : (
                  vehicleReportData.map(r => (
                    <tr key={r.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                      <td className="p-3 font-bold text-gray-955">{r.brandModel}</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded-sm font-mono text-blue-800 font-bold text-[10px]">{r.licensePlate}</span></td>
                      <td className="p-3 text-gray-500 font-semibold capitalize">{r.fuelType}</td>
                      <td className="p-3 text-center font-bold font-mono text-gray-800">{r.tripCount}</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalAllowance.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalOther.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-bold text-blue-700 bg-blue-50/30">{r.grandTotal.toLocaleString('sr-RS')} RSD</td>
                    </tr>
                  ))
                )}
              </tbody>
              {vehicleReportData.length > 0 && (
                <tfoot>
                  <tr className="bg-gray-100 font-bold border-t border-gray-200 text-gray-800">
                    <td colSpan={3} className="p-3 text-right uppercase text-[9px] tracking-wider text-gray-500">UKUPNO VOZILA:</td>
                    <td className="p-3 text-center font-bold font-mono">{vehicleReportData.reduce((sum, r) => sum + r.tripCount, 0)}</td>
                    <td className="p-3 text-right font-bold font-mono">{vehicleReportData.reduce((sum, r) => sum + r.totalAllowance, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono">{vehicleReportData.reduce((sum, r) => sum + r.totalOther, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono text-blue-800 bg-blue-50/50">{vehicleReportData.reduce((sum, r) => sum + r.grandTotal, 0).toLocaleString('sr-RS')} RSD</td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}

          {/* 3. DEPARTMENT REPORT TABLE */}
          {activeTab === 'departments' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                  <th className="p-3">Sektor / Odeljenje</th>
                  <th className="p-3 text-center">Broj zaposlenih lica</th>
                  <th className="p-3 text-center">Ukupno službenih putovanja</th>
                  <th className="p-3 text-right font-mono">Dnevnice (RSD)</th>
                  <th className="p-3 text-right font-mono">Troškovi prevoza (RSD)</th>
                  <th className="p-3 text-right font-mono">Ostali računi (RSD)</th>
                  <th className="p-3 text-right font-mono font-bold text-gray-900">Sveukupno trošak sektora</th>
                  <th className="p-3 text-right font-mono font-bold text-gray-500">Prosečan trošak po nalogu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {departmentReportData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400 italic font-medium">Nema kreiranih sektora ili putnih podataka.</td>
                  </tr>
                ) : (
                  departmentReportData.map(r => (
                    <tr key={r.department} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                      <td className="p-3 font-bold text-gray-950">{r.department}</td>
                      <td className="p-3 text-center font-mono text-gray-600 font-semibold">{r.employeeCount}</td>
                      <td className="p-3 text-center font-bold font-mono text-gray-800">{r.tripCount}</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalAllowance.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalTransport.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-medium">{r.totalOther.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-bold text-blue-700 bg-blue-50/30">{r.grandTotal.toLocaleString('sr-RS')} RSD</td>
                      <td className="p-3 text-right font-mono font-semibold text-gray-600">{r.averageTripCost.toLocaleString('sr-RS', { maximumFractionDigits: 0 })} RSD</td>
                    </tr>
                  ))
                )}
              </tbody>
              {departmentReportData.length > 0 && (
                <tfoot>
                  <tr className="bg-gray-100 font-bold border-t border-gray-200 text-gray-800">
                    <td colSpan={2} className="p-3 text-right uppercase text-[9px] tracking-wider text-gray-500">UKUPNO KORPORATIVNO:</td>
                    <td className="p-3 text-center font-bold font-mono">{departmentReportData.reduce((sum, r) => sum + r.tripCount, 0)}</td>
                    <td className="p-3 text-right font-bold font-mono">{departmentReportData.reduce((sum, r) => sum + r.totalAllowance, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono">{departmentReportData.reduce((sum, r) => sum + r.totalTransport, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono">{departmentReportData.reduce((sum, r) => sum + r.totalOther, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono text-blue-800 bg-blue-50/50">{departmentReportData.reduce((sum, r) => sum + r.grandTotal, 0).toLocaleString('sr-RS')} RSD</td>
                    <td className="p-3 text-right font-bold font-mono text-gray-600">
                      {(departmentReportData.reduce((sum, r) => sum + r.grandTotal, 0) / Math.max(departmentReportData.reduce((sum, r) => sum + r.tripCount, 0), 1)).toLocaleString('sr-RS', { maximumFractionDigits: 0 })} RSD
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
