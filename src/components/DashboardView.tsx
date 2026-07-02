/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TripRequest, Employee, Vehicle, ActivityLog, TripCalculation, User } from '../types';
import { 
  FileText, 
  Clock, 
  CheckCircle2, 
  TrendingUp, 
  Users, 
  Car, 
  Activity, 
  Printer, 
  AlertCircle,
  FileSpreadsheet,
  PlusCircle,
  PiggyBank
} from 'lucide-react';

interface DashboardViewProps {
  tripRequests: TripRequest[];
  employees: Employee[];
  vehicles: Vehicle[];
  calculations: TripCalculation[];
  activityLogs: ActivityLog[];
  currentUser: User;
  onNavigateTo: (tab: 'dashboard' | 'trips' | 'master' | 'reports' | 'print') => void;
  onSetSelectedTripForPrint: (id: string) => void;
  onCreateNewTripClick: () => void;
}

export default function DashboardView({
  tripRequests,
  employees,
  vehicles,
  calculations,
  activityLogs,
  currentUser,
  onNavigateTo,
  onSetSelectedTripForPrint,
  onCreateNewTripClick
}: DashboardViewProps) {
  const linkedEmployee = currentUser.id
    ? employees.find((employee) => employee.id === currentUser.id)
    : null;
  const canCreateRequest = currentUser.role === 'admin' || !!linkedEmployee?.is_supervisor;
  const createRestrictionMessage = 'Samo rukovodilac moze da kreira putni zahtev.';

  // Filter data based on user role to only show personal data to employees
  const filteredTrips = currentUser.role === 'admin'
    ? tripRequests
    : tripRequests.filter(t => t.employee_id === currentUser.id || t.created_by === currentUser.id);

  const filteredCalculations = currentUser.role === 'admin'
    ? calculations
    : calculations.filter(c => filteredTrips.some(t => t.id === c.trip_request_id));

  // Stats Counters based on filtered trips
  const totalTrips = filteredTrips.length;
  const pendingTrips = filteredTrips.filter(t => t.status === 'pending').length;
  const approvedTrips = filteredTrips.filter(t => t.status === 'approved').length;
  const completedTrips = filteredTrips.filter(t => t.status === 'completed').length;

  // Total amount spent (Grand total from completed calculations)
  const totalSpent = filteredCalculations
    .filter(c => c.is_finalized)
    .reduce((sum, c) => sum + c.grand_total, 0);

  const totalAdvance = filteredTrips
    .filter(t => t.status !== 'cancelled' && t.status !== 'rejected')
    .reduce((sum, t) => sum + t.advance_amount, 0);

  // Department statistics for chart
  const deptStats: { [key: string]: number } = {};
  filteredTrips.forEach(trip => {
    if (trip.status === 'completed') {
      const emp = employees.find(e => e.id === trip.employee_id);
      const calc = filteredCalculations.find(c => c.trip_request_id === trip.id);
      if (emp && calc) {
        const dept = emp.department;
        deptStats[dept] = (deptStats[dept] || 0) + calc.grand_total;
      }
    }
  });

  const deptLabels = Object.keys(deptStats);
  const deptValues = Object.values(deptStats);
  const maxDeptVal = Math.max(...deptValues, 10000);

  // Vehicle stats
  const vehicleStats: { [key: string]: number } = {};
  filteredTrips.forEach(trip => {
    if (trip.status === 'completed') {
      const veh = vehicles.find(v => v.id === trip.vehicle_id);
      const calc = filteredCalculations.find(c => c.trip_request_id === trip.id);
      if (veh && calc) {
        const key = `${veh.brand} ${veh.model} (${veh.license_plate})`;
        vehicleStats[key] = (vehicleStats[key] || 0) + calc.grand_total;
      }
    }
  });

  const vehicleLabels = Object.keys(vehicleStats).slice(0, 4);
  const vehicleValues = Object.values(vehicleStats).slice(0, 4);
  const maxVehVal = Math.max(...vehicleValues, 10000);

  return (
    <div className="flex flex-col h-full bg-gray-100 overflow-y-auto p-6 space-y-6 text-xs font-sans text-gray-800 animate-fade-in" id="dashboard-container">
      
      {/* Upper Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-5 rounded-sm border border-gray-200 shadow-sm gap-4">
        <div>
          <h1 className="text-base font-bold text-gray-900 tracking-tight uppercase">KOMANDNA TABLA SISTEMA</h1>
          <p className="text-[11px] text-gray-400 mt-0.5 font-medium">Pregled performansi, statistike putovanja i troškova u realnom vremenu.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={onCreateNewTripClick}
            disabled={!canCreateRequest}
            title={!canCreateRequest ? createRestrictionMessage : undefined}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-white font-bold text-xs rounded-sm shadow-xs transition-colors ${
              canCreateRequest ? 'bg-blue-600 hover:bg-blue-700 cursor-pointer' : 'bg-gray-300 cursor-not-allowed'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            NOVI ZAHTEV
          </button>
          <button 
            onClick={() => onNavigateTo('print')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-50 text-gray-700 font-bold text-xs border border-gray-200 rounded-sm shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            ŠTAMPA PRAZNOG OBRAZCA
          </button>
        </div>
      </div>

      {!canCreateRequest && currentUser.role !== 'admin' && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-sm text-[11px] font-semibold">
          {createRestrictionMessage}
        </div>
      )}

      {/* KPI Counters Grid */}
      <div className={`grid grid-cols-2 ${currentUser.role === 'admin' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-4`}>
        {[
          { label: currentUser.role === 'admin' ? 'Ukupno naloga' : 'Moji nalozi', val: totalTrips, icon: FileText, color: 'text-blue-600', bg: 'bg-white border-gray-200' },
          { label: currentUser.role === 'admin' ? 'Na čekanju' : 'Moji na čekanju', val: pendingTrips, icon: Clock, color: 'text-amber-600', bg: 'bg-white border-gray-200', highlight: pendingTrips > 0 },
          { label: currentUser.role === 'admin' ? 'Odobreni nalozi' : 'Moji odobreni nalozi', val: approvedTrips, icon: CheckCircle2, color: 'text-indigo-600', bg: 'bg-white border-gray-200' },
          { label: currentUser.role === 'admin' ? 'Završeni (Obračun)' : 'Moji završeni nalozi', val: completedTrips, icon: FileSpreadsheet, color: 'text-emerald-600', bg: 'bg-white border-gray-200' },
          ...(currentUser.role === 'admin' ? [{ label: 'Ukupni troškovi', val: `${totalSpent.toLocaleString('sr-RS')} RSD`, icon: PiggyBank, color: 'text-gray-900 font-extrabold', bg: 'bg-white border-gray-200' }] : [])
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className={`p-4 rounded-sm border bg-white flex items-center justify-between shadow-sm transition-transform duration-150 hover:-translate-y-0.5 ${kpi.bg}`}>
              <div className="space-y-1">
                <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">{kpi.label}</span>
                <span className={`block text-base font-bold ${kpi.color}`}>{kpi.val}</span>
              </div>
              <div className={`p-2 rounded-sm bg-gray-50 border border-gray-100 ${(kpi as any).highlight ? 'animate-pulse text-amber-500' : 'text-gray-400'}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Charts & Quick Analytics */}
      {currentUser.role === 'admin' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Cost by Department Native Chart (SVG based for stability) */}
          <div className="bg-white p-5 rounded-sm border border-gray-200 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-gray-700 text-xs tracking-tight uppercase flex items-center gap-2 mb-3 border-b border-gray-100 pb-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                Troškovi po Sektorima (RSD)
              </h3>
              {deptLabels.length === 0 ? (
                <div className="h-36 flex items-center justify-center text-gray-400 italic">
                  Nema podataka o troškovima završenih putovanja.
                </div>
              ) : (
                <div className="space-y-3 my-3">
                  {deptLabels.map((label, idx) => {
                    const val = deptStats[label];
                    const percentage = (val / maxDeptVal) * 100;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-gray-600 font-semibold">{label}</span>
                          <span className="font-bold font-mono text-gray-800">{val.toLocaleString('sr-RS')} RSD</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-sm overflow-hidden">
                          <div 
                            style={{ width: `${Math.max(percentage, 4)}%` }}
                            className="bg-indigo-600 h-full rounded-sm transition-all duration-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="text-[10px] text-gray-400 pt-2 border-t border-gray-50 italic">
              * Ažurira se automatski po završetku konačnog obračuna naloga.
            </div>
          </div>

          {/* Cost by Vehicle Chart */}
          <div className="bg-white p-5 rounded-sm border border-gray-200 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-gray-700 text-xs tracking-tight uppercase flex items-center gap-2 mb-3 border-b border-gray-100 pb-2">
                <Car className="w-4 h-4 text-blue-500" />
                Troškovi po Vozilima (Top 4)
              </h3>
              {vehicleLabels.length === 0 ? (
                <div className="h-36 flex items-center justify-center text-gray-400 italic">
                  Nema podataka o putovanjima za vozila.
                </div>
              ) : (
                <div className="space-y-3 my-3">
                  {vehicleLabels.map((label, idx) => {
                    const val = vehicleStats[label];
                    const percentage = (val / maxVehVal) * 100;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-gray-600 truncate max-w-[170px] font-semibold">{label}</span>
                          <span className="font-bold font-mono text-gray-800">{val.toLocaleString('sr-RS')} RSD</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-sm overflow-hidden">
                          <div 
                            style={{ width: `${Math.max(percentage, 4)}%` }}
                            className="bg-blue-600 h-full rounded-sm transition-all duration-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="text-[10px] text-gray-400 pt-2 border-t border-gray-50">
              Predstavlja ukupan finansijski iznos svih dnevnica i računa po vozilu.
            </div>
          </div>

          {/* Active Vehicles List / Fleet Summary */}
          <div className="bg-white p-5 rounded-sm border border-gray-200 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-gray-700 text-xs tracking-tight uppercase flex items-center gap-2 mb-3 border-b border-gray-100 pb-2">
                <Car className="w-4 h-4 text-emerald-500" />
                Status voznog parka
              </h3>
              <div className="space-y-2 my-2 max-h-44 overflow-y-auto pr-1">
                {vehicles.map((v) => {
                  // Check if vehicle is currently on trip (status approved/pending/completed)
                  const onTrip = tripRequests.some(t => 
                    t.vehicle_id === v.id && 
                    (t.status === 'approved' || t.status === 'pending')
                  );
                  return (
                    <div key={v.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-sm border border-gray-100 transition-colors">
                      <div>
                        <div className="font-bold text-gray-700">{v.brand} {v.model}</div>
                        <div className="font-mono text-[10px] text-gray-400">{v.license_plate} • {v.current_odometer.toLocaleString()} km</div>
                      </div>
                      <div>
                        <span className={`inline-flex px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider ${
                          onTrip 
                            ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' 
                            : 'bg-green-50 text-green-700 border border-green-200'
                        }`}>
                          {onTrip ? 'Na terenu' : 'Slobodan'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="text-[10px] text-gray-400 pt-2 border-t border-gray-50 flex justify-between items-center">
              <span>Aktivna vozila u bazi: <b className="text-gray-700">{vehicles.length}</b></span>
              <button onClick={() => onNavigateTo('master')} className="text-blue-600 font-bold hover:underline cursor-pointer">VIDI SVE →</button>
            </div>
          </div>

        </div>
      )}

      {/* Bottom Row: Recent Requests & Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Trip Requests Panel */}
        <div className={`bg-white p-5 rounded-sm border border-gray-200 shadow-sm flex flex-col justify-between ${
          currentUser.role === 'admin' ? 'lg:col-span-2' : 'lg:col-span-3'
        }`}>
          <div>
            <h3 className="font-bold text-gray-700 text-xs tracking-tight uppercase flex items-center gap-2 mb-3 border-b border-gray-100 pb-2">
              <FileText className="w-4 h-4 text-indigo-500" />
              {currentUser.role === 'admin' ? 'Nedavni zahtevi za putni nalog' : 'Moji nedavni zahtevi za putni nalog'}
            </h3>
            <div className="overflow-x-auto my-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-gray-400 font-bold border-b border-gray-200 text-[9px] uppercase tracking-wider">
                    <th className="pb-2.5">Broj naloga</th>
                    <th className="pb-2.5">Zaposleni</th>
                    <th className="pb-2.5">Vozilo</th>
                    <th className="pb-2.5">Destinacija</th>
                    <th className="pb-2.5">Period</th>
                    <th className="pb-2.5 text-center">Status</th>
                    <th className="pb-2.5 text-right">Akcija</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-[11px]">
                  {filteredTrips.slice(0, 5).map((trip) => {
                    const emp = employees.find(e => e.id === trip.employee_id);
                    const veh = vehicles.find(v => v.id === trip.vehicle_id);

                    return (
                      <tr key={trip.id} className="hover:bg-blue-50/50 transition-colors cursor-pointer">
                        <td className="py-2.5 font-mono font-bold text-gray-900">{trip.request_number}</td>
                        <td className="py-2.5 font-semibold text-gray-700">{emp ? `${emp.first_name} ${emp.last_name}` : 'Nepoznato'}</td>
                        <td className="py-2.5 font-mono text-[10px] text-gray-500">{veh ? veh.license_plate : 'Lokal'}</td>
                        <td className="py-2.5 text-gray-600 font-medium">
                          {trip.route_relation || 'Grad'}
                        </td>
                        <td className="py-2.5 text-gray-500 font-mono text-[10px]">{trip.departure_date}</td>
                        <td className="py-2.5 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider ${
                            trip.status === 'completed' ? 'bg-green-50 text-green-700 border border-green-200' :
                            trip.status === 'approved' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' :
                            trip.status === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' :
                            trip.status === 'rejected' ? 'bg-red-50 text-red-700 border border-red-200' :
                            'bg-gray-100 text-gray-600 border border-gray-200'
                          }`}>
                            {trip.status === 'completed' ? 'Završen' :
                             trip.status === 'approved' ? 'Odobren' :
                             trip.status === 'pending' ? 'Čeka' :
                             trip.status === 'rejected' ? 'Odbijen' : 'Nacrt'}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetSelectedTripForPrint(trip.id);
                              onNavigateTo('print');
                            }}
                            className="p-1 text-gray-400 hover:text-blue-600 hover:bg-gray-100 rounded-sm transition-all cursor-pointer"
                            title="Štampaj nalog"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="text-right pt-3 border-t border-gray-100 mt-2">
            <button 
              onClick={() => onNavigateTo('trips')} 
              className="text-blue-600 font-bold hover:underline text-xs cursor-pointer"
            >
              PRIKAŽI SVE PUTNE NALOGE →
            </button>
          </div>
        </div>

        {/* Real-Time Activity Logs Panel */}
        {currentUser.role === 'admin' && (
          <div className="bg-white p-5 rounded-sm border border-gray-200 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-gray-700 text-xs tracking-tight uppercase flex items-center gap-2 mb-3 border-b border-gray-100 pb-2">
                <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
                Sistemski Dnevnik (Zadnje promene)
              </h3>
              
              <div className="space-y-3.5 my-2 max-h-56 overflow-y-auto pr-1">
                {activityLogs.slice(0, 6).map((log) => {
                  let actionColor = 'bg-blue-50 text-blue-800 border-blue-200';
                  if (log.action === 'odobren' || log.action === 'obračunat') actionColor = 'bg-green-50 text-green-800 border-green-200';
                  if (log.action === 'odbijen' || log.action === 'obrisan') actionColor = 'bg-red-50 text-red-800 border-red-200';
                  if (log.action === 'izmenjen') actionColor = 'bg-amber-50 text-amber-800 border-amber-200';

                  return (
                    <div key={log.id} className="text-[11px] leading-relaxed border-l-2 border-gray-200 pl-3 relative space-y-1">
                      <div className="absolute w-2 h-2 rounded-full bg-gray-300 -left-[5px] top-1" />
                      <div className="flex justify-between items-center text-[9px] text-gray-400 font-mono">
                        <span className="font-bold uppercase">{log.user_name}</span>
                        <span>{log.created_at.split('T')[1]?.substring(0, 5) || '11:00'}č</span>
                      </div>
                      <div className="text-gray-600 font-medium leading-snug">
                        Korisnik je <span className={`px-1.5 py-0.2 text-[9px] rounded-sm font-bold uppercase border ${actionColor}`}>{log.action}</span>{' '}
                        zapis <b className="font-mono text-gray-900">{log.record_display}</b> u tabeli <i className="text-gray-800 font-semibold">{log.table_name}</i>.
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="text-[10px] text-gray-400 pt-2 border-t border-gray-100 font-mono text-right">
              Sistemski integritet baze: OK (Lokalan)
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
