/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import DesktopLayout from './components/DesktopLayout';
import DashboardView from './components/DashboardView';
import TripRequestsView from './components/TripRequestsView';
import MasterDataView from './components/MasterDataView';
import ReportsView from './components/ReportsView';
import PrintView from './components/PrintView';
import LoginView from './components/LoginView';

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
} from './types';

import {
  mockUsers,
  mockEmployees,
  mockVehicles,
  mockCities,
  mockRoutes,
  mockCompanies,
  mockAllowanceRates,
  mockTripRequests,
  mockTripRoutes,
  mockTripExpenses,
  mockTripCalculations,
  mockActivityLogs,
  mockDepartments
} from './data/mockData';

export default function App() {
  // Current tab selection
  const [activeTab, setActiveTab] = useState<'dashboard' | 'trips' | 'master' | 'reports' | 'print'>('dashboard');
  
  // Current logged in user (loaded from localStorage or null to trigger LoginView)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pn_current_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Clear stale session if user email is outdated
        if (parsed && parsed.email && (parsed.email.includes('milos.tomic') || parsed.email.includes('jelena.k'))) {
          localStorage.removeItem('pn_current_user');
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    }
    return null;
  });

  // Persistent Collections States
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [allowanceRates, setAllowanceRates] = useState<AllowanceRate[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  const [tripRequests, setTripRequests] = useState<TripRequest[]>([]);
  const [tripRoutes, setTripRoutes] = useState<TripRoute[]>([]);
  const [tripExpenses, setTripExpenses] = useState<TripExpense[]>([]);
  const [tripCalculations, setTripCalculations] = useState<TripCalculation[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  // Selected travel order ID specifically loaded inside Print View
  const [selectedTripForPrint, setSelectedTripForPrint] = useState<string>('');

  // Dashboard shortcuts
  const [forceOpenNewRequest, setForceOpenNewRequest] = useState(false);

  // 1. INITIALIZATION: Load from persistent SQLite database via server API
  const loadAllData = async () => {
    try {
      const [
        empsRes, vehsRes, citiesRes, routesRes, compsRes, ratesRes,
        tripsRes, tripRoutesRes, expensesRes, calcsRes, logsRes, depsRes
      ] = await Promise.all([
        fetch('/api/employees').then(r => r.json()),
        fetch('/api/vehicles').then(r => r.json()),
        fetch('/api/cities').then(r => r.json()),
        fetch('/api/routes').then(r => r.json()),
        fetch('/api/companies').then(r => r.json()),
        fetch('/api/allowance_rates').then(r => r.json()),
        fetch('/api/trip_requests').then(r => r.json()),
        fetch('/api/trip_routes').then(r => r.json()),
        fetch('/api/trip_expenses').then(r => r.json()),
        fetch('/api/trip_calculations').then(r => r.json()),
        fetch('/api/activity_logs').then(r => r.json()),
        fetch('/api/departments').then(r => r.json()).catch(() => mockDepartments)
      ]);

      setEmployees(empsRes || []);
      setVehicles(vehsRes || []);
      setCities(citiesRes || []);
      setRoutes(routesRes || []);
      setCompanies(compsRes || []);
      setAllowanceRates(ratesRes || []);
      setTripRequests(tripsRes || []);
      setTripRoutes(tripRoutesRes || []);
      setTripExpenses(expensesRes || []);
      setTripCalculations(calcsRes || []);
      setActivityLogs(logsRes || []);
      setDepartments(depsRes || mockDepartments);
      
      // select first request by default if present
      if (tripsRes && tripsRes.length > 0) {
        setSelectedTripForPrint(tripsRes[0].id);
      }
    } catch (error) {
      console.error('Baza podataka (SQLite) učitavanje neuspešno:', error);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Sync state functions that update memory state and persist to SQLite database via Express API
  const updateEmployees = async (data: Employee[]) => {
    setEmployees(data);
    try {
      await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju radnika u SQLite bazu:', error);
    }
  };

  const updateVehicles = async (data: Vehicle[]) => {
    setVehicles(data);
    try {
      await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju vozila u SQLite bazu:', error);
    }
  };

  const updateCities = async (data: City[]) => {
    setCities(data);
    try {
      await fetch('/api/cities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju gradova u SQLite bazu:', error);
    }
  };

  const updateRoutes = async (data: Route[]) => {
    setRoutes(data);
    try {
      await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju relacija u SQLite bazu:', error);
    }
  };

  const updateCompanies = async (data: Company[]) => {
    setCompanies(data);
    try {
      await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju partnera u SQLite bazu:', error);
    }
  };

  const updateAllowanceRates = async (data: AllowanceRate[]) => {
    setAllowanceRates(data);
    try {
      await fetch('/api/allowance_rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju dnevnica u SQLite bazu:', error);
    }
  };

  const updateDepartments = async (data: Department[]) => {
    setDepartments(data);
    try {
      await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju odeljenja u SQLite bazu:', error);
    }
  };

  const updateTripRequests = async (data: TripRequest[]) => {
    setTripRequests(data);
    try {
      await fetch('/api/trip_requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju putnih naloga u SQLite bazu:', error);
    }
  };

  const updateTripRoutes = async (data: TripRoute[]) => {
    setTripRoutes(data);
    try {
      await fetch('/api/trip_routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju ruta putovanja u SQLite bazu:', error);
    }
  };

  const updateTripExpenses = async (data: TripExpense[]) => {
    setTripExpenses(data);
    try {
      await fetch('/api/trip_expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju troškova u SQLite bazu:', error);
    }
  };

  const updateTripCalculations = async (data: TripCalculation[]) => {
    setTripCalculations(data);
    try {
      await fetch('/api/trip_calculations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Greška pri čuvanju obračuna u SQLite bazu:', error);
    }
  };

  // Helper to log audit activities directly to SQLite
  const addLog = async (
    action: string,
    tableName: string,
    recordId: string,
    recordDisplay: string,
    oldVal?: any,
    newVal?: any
  ) => {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      user_id: currentUser.id,
      user_name: currentUser.name,
      action,
      table_name: tableName,
      record_id: recordId,
      record_display: recordDisplay,
      old_values: oldVal ? JSON.stringify(oldVal) : undefined,
      new_values: newVal ? JSON.stringify(newVal) : undefined,
      created_at: new Date().toISOString()
    };

    const updatedLogs = [newLog, ...activityLogs];
    setActivityLogs(updatedLogs);

    try {
      await fetch('/api/activity_logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLog)
      });
    } catch (error) {
      console.error('Greška pri čuvanju loga aktivnosti u SQLite bazu:', error);
    }
  };

  if (!currentUser) {
    return (
      <LoginView
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          localStorage.setItem('pn_current_user', JSON.stringify(user));
        }}
      />
    );
  }

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('pn_current_user');
  };

  // Filter trip requests based on user role (Ordinary employee only sees their own requests)
  const filteredTripRequests = currentUser.role === 'admin'
    ? tripRequests
    : tripRequests.filter(tr => tr.employee_id === currentUser.id || tr.created_by === currentUser.id);

  const filteredTripCalculations = currentUser.role === 'admin'
    ? tripCalculations
    : tripCalculations.filter(tc => {
        const tr = tripRequests.find(r => r.id === tc.trip_request_id);
        return tr && (tr.employee_id === currentUser.id || tr.created_by === currentUser.id);
      });

  const filteredTripRoutes = currentUser.role === 'admin'
    ? tripRoutes
    : tripRoutes.filter(trRoute => {
        const tr = tripRequests.find(r => r.id === trRoute.trip_request_id);
        return tr && (tr.employee_id === currentUser.id || tr.created_by === currentUser.id);
      });

  const filteredTripExpenses = currentUser.role === 'admin'
    ? tripExpenses
    : tripExpenses.filter(te => {
        const tr = tripRequests.find(r => r.id === te.trip_request_id);
        return tr && (tr.employee_id === currentUser.id || tr.created_by === currentUser.id);
      });

  const filteredActivityLogs = currentUser.role === 'admin'
    ? activityLogs
    : activityLogs.filter(log => log.user_id === currentUser.id);

  return (
    <DesktopLayout
      activeTab={activeTab}
      onNavigateTo={setActiveTab}
      currentUser={currentUser}
      onLogout={handleLogout}
      tripRequests={filteredTripRequests}
    >
      
      {/* 1. DASHBOARD HUB (Radni sto) */}
      {activeTab === 'dashboard' && (
        <DashboardView
          tripRequests={filteredTripRequests}
          employees={employees}
          vehicles={vehicles}
          calculations={filteredTripCalculations}
          activityLogs={filteredActivityLogs}
          currentUser={currentUser}
          onNavigateTo={setActiveTab}
          onSetSelectedTripForPrint={setSelectedTripForPrint}
          onCreateNewTripClick={() => {
            setForceOpenNewRequest(true);
            setActiveTab('trips');
          }}
        />
      )}

      {/* 2. TRAVEL ORDERS WORKDESK (Putni nalozi) */}
      {activeTab === 'trips' && (
        <TripRequestsView
          tripRequests={filteredTripRequests}
          employees={employees}
          vehicles={vehicles}
          cities={cities}
          companies={companies}
          departments={departments}
          tripRoutes={filteredTripRoutes}
          tripExpenses={filteredTripExpenses}
          tripCalculations={filteredTripCalculations}
          currentUser={currentUser}
          onUpdateTripRequests={updateTripRequests}
          onUpdateTripRoutes={updateTripRoutes}
          onUpdateTripExpenses={updateTripExpenses}
          onUpdateTripCalculations={updateTripCalculations}
          onUpdateVehicles={updateVehicles}
          addLog={addLog}
          onSelectTripForPrint={setSelectedTripForPrint}
          onNavigateTo={setActiveTab}
          forceOpenNewForm={forceOpenNewRequest}
          onResetForceOpenForm={() => setForceOpenNewRequest(false)}
        />
      )}

      {/* 3. MASTER DATA REGISTERS (Šifarnici) */}
      {activeTab === 'master' && (
        <MasterDataView
          employees={employees}
          vehicles={vehicles}
          cities={cities}
          routes={routes}
          companies={companies}
          allowanceRates={allowanceRates}
          departments={departments}
          onUpdateEmployees={updateEmployees}
          onUpdateVehicles={updateVehicles}
          onUpdateCities={updateCities}
          onUpdateRoutes={updateRoutes}
          onUpdateCompanies={updateCompanies}
          onUpdateAllowanceRates={updateAllowanceRates}
          onUpdateDepartments={updateDepartments}
          addLog={addLog}
        />
      )}

      {/* 4. ANALYTICS AND COST SPREADSHEETS (Knjiga izveštaja) */}
      {activeTab === 'reports' && (
        <ReportsView
          tripRequests={filteredTripRequests}
          employees={employees}
          vehicles={vehicles}
          calculations={filteredTripCalculations}
        />
      )}

      {/* 5. PRINT HUB & BLANK TEMPLATES (Štamparija) */}
      {activeTab === 'print' && (
        <PrintView
          tripRequests={filteredTripRequests}
          employees={employees}
          vehicles={vehicles}
          cities={cities}
          companies={companies}
          departments={departments}
          tripRoutes={filteredTripRoutes}
          tripExpenses={filteredTripExpenses}
          tripCalculations={filteredTripCalculations}
          initialSelectedTripId={selectedTripForPrint}
          onBack={() => setActiveTab('dashboard')}
        />
      )}

    </DesktopLayout>
  );
}
