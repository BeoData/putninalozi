/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  TripRequest, 
  TripTraveler,
  Employee, 
  Vehicle, 
  City, 
  Company, 
  TripRoute, 
  TripExpense, 
  TripCalculation, 
  User,
  TripStatus,
  ExpenseType,
  Department
} from '../types';
import { 
  FileText, 
  Clock, 
  CheckSquare, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  Printer, 
  Check, 
  X, 
  Sliders, 
  Receipt,
  MapPin,
  Calendar,
  DollarSign,
  Car,
  UserCheck
} from 'lucide-react';
import { calculateSerbianAllowance, isVehicleAvailable, generateRequestNumber } from '../utils/calculationHelper';

interface TripRequestsViewProps {
  tripRequests: TripRequest[];
  employees: Employee[];
  vehicles: Vehicle[];
  cities: City[];
  companies: Company[];
  departments?: Department[];
  tripRoutes: TripRoute[];
  tripExpenses: TripExpense[];
  tripCalculations: TripCalculation[];
  currentUser: User;
  
  onUpdateTripRequests: (data: TripRequest[]) => void;
  onUpdateTripRoutes: (data: TripRoute[]) => void;
  onUpdateTripExpenses: (data: TripExpense[]) => void;
  onUpdateTripCalculations: (data: TripCalculation[]) => void;
  onUpdateVehicles: (data: Vehicle[]) => void;
  
  addLog: (action: string, tableName: string, recordId: string, recordDisplay: string, oldVal?: any, newVal?: any) => void;
  onSelectTripForPrint: (id: string) => void;
  onNavigateTo: (tab: 'dashboard' | 'trips' | 'master' | 'reports' | 'print') => void;
  
  // triggers for opening forms directly from dashboard
  forceOpenNewForm?: boolean;
  onResetForceOpenForm?: () => void;
}

export default function TripRequestsView({
  tripRequests,
  employees,
  vehicles,
  cities,
  companies,
  departments = [],
  tripRoutes,
  tripExpenses,
  tripCalculations,
  currentUser,
  onUpdateTripRequests,
  onUpdateTripRoutes,
  onUpdateTripExpenses,
  onUpdateTripCalculations,
  onUpdateVehicles,
  addLog,
  onSelectTripForPrint,
  onNavigateTo,
  forceOpenNewForm,
  onResetForceOpenForm
}: TripRequestsViewProps) {
  const currentEmployeeRecord = currentUser.id
    ? employees.find((employee) => employee.id === currentUser.id)
    : null;
  const currentUserCanCreate = currentUser.role === 'admin' || !!currentEmployeeRecord?.is_supervisor;
  const createRestrictionMessage = 'Samo lica sa ulogom rukovodioca mogu da kreiraju putni zahtev.';

  // ERP Split-Screen Selection
  const [selectedTripId, setSelectedTripId] = useState<string>(tripRequests[0]?.id || '');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchEmployee, setSearchEmployee] = useState<string>('');
  const [editingTripId, setEditingTripId] = useState<string | null>(null);

  // Active form view controllers
  const [isCreating, setIsCreating] = useState(forceOpenNewForm || false);
  const [isRealizing, setIsRealizing] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  // Forms states - NEW TRIP REQUEST
  const [newRequest, setNewRequest] = useState({
    employee_id: currentUser.id || employees[0]?.id || '',
    vehicle_id: vehicles[0]?.id || '',
    destination_id: cities[0]?.id || '',
    purpose: '',
    departure_date: new Date().toISOString().split('T')[0],
    return_date: new Date().toISOString().split('T')[0],
    departure_time: '08:00',
    return_time: '16:00',
    advance_amount: 0,
    funding_code: 'BUDŽET-2026',
    department_id: '',
    department_name: '',
    department_address: '',
    driver_employee_id: '',
    planned_arrival_time: '10:00',
    planned_arrival_date: new Date().toISOString().split('T')[0],
    employee_position: '',
    other_travelers: '',
    child_transport_required: false,
    child_birth_year: '',
    short_trip_reason: '',
    attachment_note: '/'
  });

  // Dinamičke etape rute — svaka etapa je par [odakle, kuda]
  const [routeStops, setRouteStops] = useState<string[]>(['', '']);

  // Višestruki stručni radnici (podnosioci) — početno prazan red
  const [travelers, setTravelers] = useState<TripTraveler[]>([
    { employee_id: '', reason: '' }
  ]);

  // Izračunavanje relacije iz etapa
  const computedRouteRelation = routeStops.filter(s => s.trim() !== '').join(' – ');

  const addRouteStop = () => setRouteStops(prev => [...prev, '']);
  const removeRouteStop = (idx: number) => setRouteStops(prev => prev.filter((_, i) => i !== idx));
  const updateRouteStop = (idx: number, val: string) => setRouteStops(prev => prev.map((s, i) => i === idx ? val : s));

  const addTraveler = () => setTravelers(prev => [...prev, { employee_id: '', reason: '' }]);
  const removeTraveler = (idx: number) => setTravelers(prev => prev.filter((_, i) => i !== idx));
  const updateTraveler = (idx: number, field: keyof TripTraveler, val: string) =>
    setTravelers(prev => prev.map((t, i) => i === idx ? { ...t, [field]: val } : t));

  const [requestError, setRequestError] = useState('');

  const handleDepartmentChange = (deptId: string) => {
    const dept = departments.find(d => d.id === deptId);
    if (dept) {
      setNewRequest(prev => ({
        ...prev,
        department_id: dept.id,
        department_name: dept.name,
        department_address: dept.address
      }));
    } else {
      setNewRequest(prev => ({
        ...prev,
        department_id: '',
        department_name: '',
        department_address: ''
      }));
    }
  };

  const handleDriverChange = (driverId: string) => {
    const drivers = employees.filter(emp => emp.position === 'Vozač');
    const driverIndex = drivers.findIndex(d => d.id === driverId);
    
    let matchedVehicleId = vehicles[0]?.id || '';
    if (driverIndex !== -1 && vehicles.length > 0) {
      const vehicleIndex = driverIndex % vehicles.length;
      matchedVehicleId = vehicles[vehicleIndex].id;
    }

    setNewRequest(prev => ({
      ...prev,
      driver_employee_id: driverId,
      vehicle_id: matchedVehicleId
    }));
  };

  // Forms states - TRIP REALIZATION (Povratak sa puta)
  const [realization, setRealization] = useState({
    actual_return_date: new Date().toISOString().split('T')[0],
    actual_return_time: '17:00',
    start_odometer: 0,
    end_odometer: 0,
    report_text: '',
    // up to 4 route segments
    routesList: [] as Omit<TripRoute, 'id' | 'trip_request_id'>[],
    // expenses lists
    expensesList: [] as Omit<TripExpense, 'id' | 'trip_request_id'>[]
  });

  const [realizationError, setRealizationError] = useState('');

  // Forms states - EXPENSE ADD ON THE FLY
  const [tempExpense, setTempExpense] = useState({
    expense_type: 'toll' as ExpenseType,
    expense_date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    currency: 'RSD',
    receiptAttached: false
  });

  // ERP Navigation / Triggers
  React.useEffect(() => {
    if (forceOpenNewForm) {
      if (!currentUserCanCreate) {
        setRequestError(createRestrictionMessage);
        onResetForceOpenForm?.();
        return;
      }
      setIsCreating(true);
      setIsRealizing(false);
      setIsCalculating(false);
      onResetForceOpenForm?.();
    }
  }, [forceOpenNewForm, currentUserCanCreate, createRestrictionMessage, onResetForceOpenForm]);

  React.useEffect(() => {
    if (isCreating) {
      const editingTrip = editingTripId ? tripRequests.find(t => t.id === editingTripId) : null;
      if (editingTrip) {
        const parsedTravelers = editingTrip.travelers_json ? (() => {
          try { return JSON.parse(editingTrip.travelers_json) as TripTraveler[]; } catch { return []; }
        })() : [];
        const routeParts = editingTrip.route_relation ? editingTrip.route_relation.split(' - ').map(s => s.trim()).filter(Boolean) : [];
        setNewRequest(prev => ({
          ...prev,
          employee_id: editingTrip.employee_id,
          vehicle_id: editingTrip.vehicle_id,
          destination_id: editingTrip.destination_id,
          purpose: editingTrip.purpose,
          departure_date: editingTrip.departure_date,
          return_date: editingTrip.return_date,
          departure_time: editingTrip.departure_time,
          return_time: editingTrip.return_time,
          advance_amount: editingTrip.advance_amount,
          funding_code: editingTrip.funding_code || prev.funding_code,
          department_id: editingTrip.department_id || '',
          department_name: editingTrip.department_name || '',
          department_address: editingTrip.department_address || '',
          driver_employee_id: editingTrip.driver_employee_id || '',
          planned_arrival_time: editingTrip.planned_arrival_time || '10:00',
          planned_arrival_date: editingTrip.planned_arrival_date || editingTrip.departure_date,
          employee_position: editingTrip.employee_position || '',
          other_travelers: editingTrip.other_travelers || '',
          child_transport_required: !!editingTrip.child_transport_required,
          child_birth_year: editingTrip.child_birth_year || '',
          short_trip_reason: editingTrip.short_trip_reason || '',
          attachment_note: editingTrip.attachment_note || '/'
        }));
        setRouteStops(routeParts.length > 0 ? routeParts : ['', '']);
        setTravelers(parsedTravelers.length > 0 ? parsedTravelers : [{ employee_id: editingTrip.employee_id, reason: editingTrip.purpose }]);
        return;
      }
      const defaultDept = departments && departments.length > 0 ? departments[0] : null;
    const defaultEmpId = currentUser.id || employees[0]?.id || '';
      setNewRequest(prev => ({
        ...prev,
        employee_id: defaultEmpId,
        department_id: defaultDept ? defaultDept.id : '',
        department_name: defaultDept ? defaultDept.name : '',
        department_address: defaultDept ? defaultDept.address : '',
        driver_employee_id: '',
        planned_arrival_time: '10:00',
        employee_position: '',
        other_travelers: '',
        child_transport_required: false,
        child_birth_year: '',
        short_trip_reason: '',
        attachment_note: '/'
      }));
      setRouteStops(['', '']);
      setTravelers([{ employee_id: '', reason: '' }]);
    }
  }, [isCreating, editingTripId, tripRequests, currentUser, employees, departments]);

  const activeTrip = tripRequests.find(t => t.id === selectedTripId);
  const activeEmployee = activeTrip ? employees.find(e => e.id === activeTrip.employee_id) : null;
  const activeVehicle = activeTrip ? vehicles.find(v => v.id === activeTrip.vehicle_id) : null;
  const activeDestination = activeTrip ? cities.find(c => c.id === activeTrip.destination_id) : null;
  const activeRoutes = activeTrip ? tripRoutes.filter(r => r.trip_request_id === activeTrip.id) : [];
  const activeExpenses = activeTrip ? tripExpenses.filter(e => e.trip_request_id === activeTrip.id) : [];
  const activeCalc = activeTrip ? tripCalculations.find(c => c.trip_request_id === activeTrip.id) : null;
  const canEditSelectedTrip = !!activeTrip && currentUserCanCreate && (activeTrip.status === 'needs_revision' || activeTrip.status === 'draft');

  // Handler: CREATE NEW REQUEST
  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setRequestError('');

    if (!currentUserCanCreate) {
      setRequestError(createRestrictionMessage);
      return;
    }

    const departureDateStr = newRequest.departure_date;
    const returnDateStr = newRequest.return_date;

    if (departureDateStr > returnDateStr) {
      setRequestError('Datum polaska ne može biti posle datuma povratka.');
      return;
    }

    // Vehicle Availability Check
    const available = isVehicleAvailable(
      newRequest.vehicle_id,
      departureDateStr,
      returnDateStr,
      tripRequests
    );

    if (!available) {
      setRequestError('Izabrano vozilo je već rezervisano za traženi period. Molimo izaberite drugo slobodno vozilo ili promenite datume.');
      return;
    }

    // Generate Request Number (PN-YYYY-MM-XXXXX)
    const requestNumber = generateRequestNumber(newRequest.departure_date, tripRequests);
    const newId = editingTripId || `trip-${Date.now()}`;

    // Izračunaj relaciju iz etapa
    const computedRelation = routeStops.filter(s => s.trim() !== '').join(' – ');

    // Primarni putnik = prvi u listi travelers (ako je prazno, uzmi newRequest.employee_id)
    const primaryTravelerId = travelers[0]?.employee_id || newRequest.employee_id;
    const primaryEmp = employees.find(e => e.id === primaryTravelerId);

    const tripPayload: TripRequest = {
      id: newId,
      request_number: requestNumber,
      employee_id: primaryTravelerId,
      vehicle_id: newRequest.vehicle_id,
      destination_id: newRequest.destination_id,
      purpose: travelers[0]?.reason || newRequest.purpose,
      departure_date: newRequest.departure_date,
      return_date: newRequest.return_date,
      departure_time: newRequest.departure_time,
      return_time: newRequest.return_time,
      status: currentUser.role === 'admin' ? 'approved' : (editingTripId ? 'pending' : 'pending'),
      advance_amount: Number(newRequest.advance_amount),
      funding_code: newRequest.funding_code,
      created_by: currentUser.id,
      created_at: new Date().toISOString(),
      department_id: newRequest.department_id || undefined,
      department_name: newRequest.department_name || undefined,
      department_address: newRequest.department_address || undefined,
      driver_employee_id: newRequest.driver_employee_id || undefined,
      planned_arrival_time: newRequest.planned_arrival_time || undefined,
      planned_arrival_date: newRequest.planned_arrival_date || undefined,
      route_relation: computedRelation || undefined,
      employee_position: primaryEmp?.position || newRequest.employee_position || undefined,
      travelers_json: JSON.stringify(travelers.filter(t => t.employee_id !== '')),
      other_travelers: newRequest.other_travelers || undefined,
      child_transport_required: newRequest.child_transport_required,
      child_birth_year: newRequest.child_birth_year || undefined,
      short_trip_reason: newRequest.short_trip_reason || undefined,
      attachment_note: newRequest.attachment_note || undefined
    };

    const updatedTrips = editingTripId
      ? tripRequests.map(tr => tr.id === editingTripId ? tripPayload : tr)
      : [...tripRequests, tripPayload];
    onUpdateTripRequests(updatedTrips);
    addLog(
      editingTripId ? 'izmenjen i poslat na odobrenje' : (currentUser.role === 'admin' ? 'odobren' : 'kreiran'),
      'trip_requests',
      newId,
      requestNumber
    );

    setSelectedTripId(newId);
    setIsCreating(false);
    setEditingTripId(null);
    alert(editingTripId
      ? `Zahtev ${requestNumber} je izmenjen i ponovo poslat na odobrenje.`
      : `Uspešno kreiran putni nalog ${requestNumber}. ${currentUser.role === 'admin' ? 'Nalog je automatski odobren pošto ste administrator.' : 'Zahtev je poslat na odobrenje.'}`);
  };

  // Handler: ADMIN APPROVAL / REJECTION / REVISION
  const handleAdminApproval = (id: string, decision: 'approve' | 'reject' | 'revise', notes?: string) => {
    const updated = tripRequests.map(trip => {
      if (trip.id === id) {
        const nextStatus: TripStatus =
          decision === 'approve' ? 'approved' :
          decision === 'reject' ? 'rejected' :
          'needs_revision';
        return {
          ...trip,
          status: nextStatus,
          admin_notes: notes || (
            decision === 'approve'
              ? 'Odobreno od strane administratora.'
              : decision === 'reject'
                ? 'Odbijeno od strane administratora.'
                : 'Vraćeno na dopunu od strane administratora.'
          ),
          approved_by: currentUser.id,
          approved_at: new Date().toISOString()
        };
      }
      return trip;
    });

    onUpdateTripRequests(updated);
    addLog(
      decision === 'approve' ? 'odobren' : decision === 'reject' ? 'odbijen' : 'vraćen na dopunu',
      'trip_requests',
      id,
      tripRequests.find(t => t.id === id)?.request_number || 'PN-00000'
    );
  };

  // Handler: PREPARE REALIZATION VIEW (POVRTATAK SA PUTA)
  const handleOpenRealization = () => {
    if (!activeTrip) return;
    
    // Autofill initial actual values based on planned
    const veh = vehicles.find(v => v.id === activeTrip.vehicle_id);
    
    setRealization({
      actual_return_date: activeTrip.return_date,
      actual_return_time: activeTrip.return_time,
      start_odometer: veh ? veh.current_odometer : 112000,
      end_odometer: veh ? (veh.current_odometer + 400) : 112400, // guess 400km
      report_text: '',
      // standard 2 segments: To destination and back
      routesList: [
        {
          route_order: 1,
          departure_city_id: 'cit-1', // Beograd (Sedište)
          arrival_city_id: activeTrip.destination_id,
          distance_km: 200, // guessed
          transport_type: 'Službeno vozilo',
          notes: 'Vožnja u polasku.'
        },
        {
          route_order: 2,
          departure_city_id: activeTrip.destination_id,
          arrival_city_id: 'cit-1', // Beograd
          distance_km: 200,
          transport_type: 'Službeno vozilo',
          notes: 'Povratak u polaznu stanicu.'
        }
      ],
      expensesList: []
    });
    setRealizationError('');
    setIsRealizing(true);
  };

  // Add item to temporary realization route list
  const handleAddRealizationRoute = () => {
    if (realization.routesList.length >= 4) {
      alert('Dozvoljeno je unošenje najviše 4 relacije puta po nalogu.');
      return;
    }
    const order = realization.routesList.length + 1;
    setRealization({
      ...realization,
      routesList: [
        ...realization.routesList,
        {
          route_order: order,
          departure_city_id: 'cit-1',
          arrival_city_id: activeTrip?.destination_id || 'cit-2',
          distance_km: 100,
          transport_type: 'Službeno vozilo',
          notes: ''
        }
      ]
    });
  };

  // Remove last route from realization
  const handleRemoveRealizationRoute = (idx: number) => {
    const updated = realization.routesList.filter((_, i) => i !== idx).map((r, i) => ({
      ...r,
      route_order: i + 1
    }));
    setRealization({ ...realization, routesList: updated });
  };

  // Add temporary expense to realization expense list
  const handleAddTempExpense = () => {
    if (tempExpense.amount <= 0 || !tempExpense.description) {
      alert('Molimo unesite ispravan opis i iznos troška.');
      return;
    }

    const payload: Omit<TripExpense, 'id' | 'trip_request_id'> = {
      expense_type: tempExpense.expense_type,
      expense_date: tempExpense.expense_date,
      description: tempExpense.description,
      amount: Number(tempExpense.amount),
      currency: tempExpense.currency,
      is_approved: true,
      receipt_path: tempExpense.receiptAttached ? `sken_racuna_${Date.now()}.pdf` : undefined
    };

    setRealization({
      ...realization,
      expensesList: [...realization.expensesList, payload]
    });

    // Reset temp expense form
    setTempExpense({
      expense_type: 'toll',
      expense_date: new Date().toISOString().split('T')[0],
      description: '',
      amount: 0,
      currency: 'RSD',
      receiptAttached: false
    });
  };

  // Remove expense from realization list
  const handleRemoveRealizationExpense = (idx: number) => {
    setRealization({
      ...realization,
      expensesList: realization.expensesList.filter((_, i) => i !== idx)
    });
  };

  // SUBMIT REALIZATION FOR ACCOUNT CALCULATION
  const handleSaveRealization = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;
    setRealizationError('');

    // Validations
    if (realization.end_odometer < realization.start_odometer) {
      setRealizationError('Krajnja kilometraža ne može biti manja od početne.');
      return;
    }

    const totalKmByOdometer = realization.end_odometer - realization.start_odometer;
    const totalKmByRoutes = realization.routesList.reduce((sum, r) => sum + r.distance_km, 0);

    // Create the actual routes in DB
    const createdRoutes: TripRoute[] = realization.routesList.map((r, i) => ({
      id: `tr-seg-${Date.now()}-${i}`,
      trip_request_id: activeTrip.id,
      ...r,
      start_odometer: i === 0 ? realization.start_odometer : undefined,
      end_odometer: i === realization.routesList.length - 1 ? realization.end_odometer : undefined
    }));

    // Create the expenses in DB
    const createdExpenses: TripExpense[] = realization.expensesList.map((exp, i) => ({
      id: `exp-seg-${Date.now()}-${i}`,
      trip_request_id: activeTrip.id,
      ...exp
    }));

    // Calculate Allowance
    const departureFullStr = `${activeTrip.departure_date} ${activeTrip.departure_time}`;
    const returnFullStr = `${realization.actual_return_date} ${realization.actual_return_time}`;
    
    // domestic rate is 3,000 RSD
    const rateVal = 3000;
    const calculated = calculateSerbianAllowance(departureFullStr, returnFullStr, rateVal);

    // Transport cost: if any route segment uses 'Sopstveno vozilo', refund at 40 RSD/km
    let transportCost = 0;
    realization.routesList.forEach(r => {
      if (r.transport_type === 'Sopstveno vozilo') {
        transportCost += r.distance_km * 40;
      }
    });

    const otherCosts = realization.expensesList.reduce((sum, e) => sum + e.amount, 0);
    const grandTotal = calculated.totalAllowance + transportCost + otherCosts;
    const finalAmount = grandTotal - activeTrip.advance_amount;

    const calcPayload: TripCalculation = {
      id: `calc-${Date.now()}`,
      trip_request_id: activeTrip.id,
      departure_datetime: departureFullStr,
      return_datetime: returnFullStr,
      total_hours: calculated.totalHours,
      total_days: calculated.allowanceDays,
      daily_allowance_rate: rateVal,
      total_allowance: calculated.totalAllowance,
      total_transport_cost: transportCost,
      total_other_costs: otherCosts,
      grand_total: grandTotal,
      final_amount: finalAmount,
      attachments_count: createdExpenses.length,
      report_text: realization.report_text || 'Svrha puta je u celosti ostvarena, nema primedbi.',
      is_finalized: false // Will be finalized by admin on Konačni obračun
    };

    // Save lists
    onUpdateTripRoutes([...tripRoutes.filter(r => r.trip_request_id !== activeTrip.id), ...createdRoutes]);
    onUpdateTripExpenses([...tripExpenses.filter(e => e.trip_request_id !== activeTrip.id), ...createdExpenses]);
    onUpdateTripCalculations([...tripCalculations.filter(c => c.trip_request_id !== activeTrip.id), calcPayload]);

    // Update vehicle odometer
    const updatedVehicles = vehicles.map(v => {
      if (v.id === activeTrip.vehicle_id) {
        return {
          ...v,
          current_odometer: realization.end_odometer
        };
      }
      return v;
    });
    onUpdateVehicles(updatedVehicles);

    // Update Trip status to completed (or awaiting calculation)
    const updatedTrips = tripRequests.map(t => {
      if (t.id === activeTrip.id) {
        return {
          ...t,
          status: 'completed' as TripStatus // completed, but can be finalized
        };
      }
      return t;
    });
    onUpdateTripRequests(updatedTrips);

    addLog('izmenjen', 'trip_calculations', calcPayload.id, activeTrip.request_number);
    setIsRealizing(false);
    alert('Podaci sa puta su uspešno sačuvani i poslati na konačni obračun administraciji.');
  };

  // Handler: ADMIN FINALIZE KONAČNI OBRAČUN
  const handleFinalizeCalculation = () => {
    if (!activeTrip || !activeCalc) return;

    const updatedCalculations = tripCalculations.map(c => {
      if (c.id === activeCalc.id) {
        return {
          ...c,
          is_finalized: true,
          finalized_at: new Date().toISOString()
        };
      }
      return c;
    });

    onUpdateTripCalculations(updatedCalculations);
    addLog('obračunat', 'trip_requests', activeTrip.id, activeTrip.request_number);
    alert(`Putni nalog ${activeTrip.request_number} je uspešno knjigovodstveno obračunat i zatvoren.`);
  };

  // Filters calculation
  const filteredTrips = tripRequests.filter(trip => {
    // Status filter
    if (filterStatus !== 'all' && trip.status !== filterStatus) return false;

    // Search Employee
    if (searchEmployee) {
      const emp = employees.find(e => e.id === trip.employee_id);
      if (!emp) return false;
      const fullName = `${emp.first_name} ${emp.last_name}`.toLowerCase();
      if (!fullName.includes(searchEmployee.toLowerCase()) && !trip.request_number.toLowerCase().includes(searchEmployee.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  return (
    <div className="flex h-full bg-gray-100 text-gray-800 font-sans text-xs animate-fade-in" id="trips-view-split-workdesk">
      
      {/* LEFT COLUMN: Travel orders list panel (Spanning 1/3 of space on desktop) */}
      <div className={`w-full md:w-[340px] shrink-0 border-r border-gray-200 bg-white flex flex-col h-full ${isCreating || isRealizing ? 'hidden md:flex' : 'flex'}`}>
        
        {/* Quick List search & filters */}
        <div className="p-4 border-b border-gray-200 bg-gray-50 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-gray-900 uppercase tracking-tight text-xs">Aktivni Nalozi ({filteredTrips.length})</h3>
            <button
              onClick={() => {
                if (!currentUserCanCreate) {
                  setRequestError(createRestrictionMessage);
                  return;
                }
                setIsCreating(true);
                setIsRealizing(false);
                setIsCalculating(false);
              }}
              disabled={!currentUserCanCreate}
              title={!currentUserCanCreate ? createRestrictionMessage : undefined}
              className={`flex items-center gap-1 text-[10px] text-white font-bold px-2 py-1 rounded-sm transition-colors uppercase tracking-wider shadow-xs ${
                currentUserCanCreate ? 'bg-blue-600 hover:bg-blue-700 cursor-pointer' : 'bg-gray-300 cursor-not-allowed'
              }`}
            >
              <Plus className="w-3 h-3" />
              Novi nalog
            </button>
          </div>

          {!currentUserCanCreate && (
            <div className="p-2 bg-amber-50 border border-amber-200 rounded-sm text-[10px] text-amber-800 font-semibold">
              {createRestrictionMessage}
            </div>
          )}

          <input
            type="text"
            placeholder="Pretraga po zaposlenom / nalogu..."
            value={searchEmployee}
            onChange={(e) => setSearchEmployee(e.target.value)}
            className="w-full border border-gray-200 p-1.5 rounded-sm text-xs focus:outline-hidden bg-white font-sans"
          />

          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
            {[ 
              { key: 'all', label: 'Svi' },
              { key: 'pending', label: 'Na čekanju' },
              { key: 'needs_revision', label: 'Na dopuni' },
              { key: 'approved', label: 'Odobreni' },
              { key: 'completed', label: 'Završeni' },
              { key: 'rejected', label: 'Odbijeni' },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setFilterStatus(tab.key)}
                className={`px-2 py-1 rounded-sm text-[9px] font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                  filterStatus === tab.key 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'bg-white hover:bg-gray-100 text-gray-650 border border-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Travel orders list scrollable */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 bg-white" id="trips-scroller">
          {filteredTrips.length === 0 ? (
            <div className="p-8 text-center text-gray-400 italic font-semibold">Nema naloga za prikaz.</div>
          ) : (
            filteredTrips.map(trip => {
              const emp = employees.find(e => e.id === trip.employee_id);
              const isSelected = trip.id === selectedTripId && !isCreating;
              
              let statusColor = 'bg-gray-100 text-gray-600 border-gray-200';
              if (trip.status === 'pending') statusColor = 'bg-amber-50 text-amber-750 border-amber-200';
              if (trip.status === 'approved') statusColor = 'bg-blue-50 text-blue-750 border-blue-200';
              if (trip.status === 'completed') statusColor = 'bg-green-50 text-green-755 border-green-200';
              if (trip.status === 'rejected') statusColor = 'bg-red-50 text-red-755 border-red-200';

              return (
                <button
                  key={trip.id}
                  onClick={() => {
                    setSelectedTripId(trip.id);
                    setIsCreating(false);
                    setIsRealizing(false);
                    setIsCalculating(false);
                  }}
                  className={`w-full text-left p-3.5 flex flex-col gap-1.5 border-l-4 transition-colors cursor-pointer ${
                    isSelected 
                      ? 'bg-blue-50/50 border-blue-600 text-blue-955' 
                      : 'bg-white hover:bg-gray-50 border-transparent text-gray-800'
                  }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="font-mono font-bold text-[11px]">{trip.request_number}</span>
                    <span className={`px-1.5 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-wider border ${statusColor}`}>
                      {trip.status === 'pending' ? 'Čeka' : 
                       trip.status === 'approved' ? 'Odobren' : 
                       trip.status === 'completed' ? 'Završen' : 
                       trip.status === 'rejected' ? 'Odbijen' : 'Nacrt'}
                    </span>
                  </div>

                  <div className="font-bold text-gray-900 text-xs">{emp ? `${emp.first_name} ${emp.last_name}` : 'Nepoznato lice'}</div>
                  
                  <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                    <span className="flex items-center gap-1 font-semibold"><MapPin className="w-3 h-3 text-gray-400" /> {trip.route_relation || cities.find(c => c.id === trip.destination_id)?.name || '—'}</span>
                    <span className="flex items-center gap-1 font-semibold"><Calendar className="w-3 h-3 text-gray-400" /> {trip.departure_date}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Action Desk / ERP Details panel */}
      <div className="flex-1 flex flex-col h-full bg-gray-150 overflow-hidden">
        
        {/* VIEW 1: CREATE NEW REQUEST FORM */}
        {isCreating ? (
          <form onSubmit={handleCreateRequest} className="p-6 flex-1 overflow-y-auto space-y-4 bg-white" id="form-new-request">
            <div className="flex justify-between items-center border-b border-gray-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5 uppercase">
                  <FileText className="w-5 h-5 text-blue-600" />
                  {editingTripId ? 'Izmena zahteva za službeno putovanje' : 'Novi Zahtev za Službeno Putovanje'}
                </h2>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                  {editingTripId ? 'IZMENA I PONOVNO SLANJE NA ODOBRENJE' : 'KREIRANJE I SLANJE NALOGA NA ADMINISTRATIVNO ODOBRENJE'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setEditingTripId(null);
                }}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-sm font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
              >
                Nazad
              </button>
            </div>

            {requestError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-red-700 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{requestError}</span>
              </div>
            )}

            {/* ОБРАЗАЦ БР. 4 — polja tačno po Excel šablonu */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">

              {/* Odeljenje + Adresa */}
              <div className="col-span-2 grid grid-cols-2 gap-4 p-3 bg-blue-50/40 border border-blue-100 rounded-sm">
                <div>
                  <label className="block text-[10px] font-bold text-blue-900 mb-1 uppercase tracking-wider">Одељење *</label>
                  <select
                    value={newRequest.department_id}
                    required
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className="w-full border border-blue-200 p-2 rounded-sm bg-white text-xs font-bold focus:outline-none text-blue-950"
                  >
                    <option value="">— Izaberite odeljenje —</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase tracking-wider">Адреса</label>
                  <input
                    type="text" readOnly
                    value={newRequest.department_address}
                    placeholder="— auto-popunjeno —"
                    className="w-full border border-gray-200 p-2 rounded-sm bg-gray-50 text-xs font-semibold text-gray-500 cursor-not-allowed"
                  />
                </div>
              </div>

              {/* ====== РЕЛАЦИЈА СЛУЖБЕНОГ ПУТА — динамичке етапе ====== */}
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider">
                    Релација службеног пута *
                  </label>
                  <button
                    type="button"
                    onClick={addRouteStop}
                    className="flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-sm text-blue-700 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3" /> Додај место
                  </button>
                </div>

                {/* Lista mesta */}
                <div className="space-y-1.5">
                  {routeStops.map((stop, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-gray-400 w-4 shrink-0">{idx + 1}.</span>
                      <input
                        type="text"
                        value={stop}
                        placeholder={idx === 0 ? 'Полазна тачка (нпр. Beograd)' : idx === routeStops.length - 1 ? 'Завршна тачка' : `Међустаница ${idx}`}
                        onChange={(e) => updateRouteStop(idx, e.target.value)}
                        className="flex-1 border border-gray-300 p-1.5 rounded-sm text-xs font-semibold focus:outline-none focus:border-blue-400"
                      />
                      {routeStops.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeRouteStop(idx)}
                          className="p-1 text-red-400 hover:text-red-600 cursor-pointer"
                          title="Уклони"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Auto-generisana relacija */}
                {computedRouteRelation && (
                  <div className="mt-2 px-3 py-2 bg-green-50 border border-green-200 rounded-sm">
                    <span className="text-[9px] font-bold text-green-700 uppercase tracking-wider">Релација: </span>
                    <span className="text-xs font-bold text-green-900">{computedRouteRelation}</span>
                  </div>
                )}
              </div>

              {/* Datum polaska / povratka */}
              <div>
                <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Датум путовања (полазак) *</label>
                <input
                  type="date" required
                  value={newRequest.departure_date}
                  onChange={(e) => setNewRequest({ ...newRequest, departure_date: e.target.value })}
                  className="w-full border border-gray-300 p-2 rounded-sm font-mono text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Датум путовања (повратак) *</label>
                <input
                  type="date" required
                  value={newRequest.return_date}
                  onChange={(e) => setNewRequest({ ...newRequest, return_date: e.target.value })}
                  className="w-full border border-gray-300 p-2 rounded-sm font-mono text-xs focus:outline-none"
                />
              </div>

              {/* ====== СТРУЧНИ РАДНИЦИ — динамичка табела ====== */}
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wider">
                    Стручни радници (подносиоци) *
                  </label>
                  {travelers.length < 4 && (
                    <button
                      type="button"
                      onClick={addTraveler}
                      className="flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-sm text-blue-700 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Додај радника
                    </button>
                  )}
                </div>
                <div className="border border-gray-200 rounded-sm overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-100 border-b border-gray-200">
                        <th className="p-2 text-left font-bold text-gray-600 text-[10px] uppercase w-8">#</th>
                        <th className="p-2 text-left font-bold text-gray-600 text-[10px] uppercase">Ime i prezime</th>
                        <th className="p-2 text-left font-bold text-gray-600 text-[10px] uppercase w-28">Radno mesto</th>
                        <th className="p-2 text-left font-bold text-gray-600 text-[10px] uppercase">Razlog putovanja</th>
                        <th className="p-2 text-left font-bold text-gray-600 text-[10px] uppercase">Saglasnost rukovodioca</th>
                        <th className="p-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {travelers.map((t, idx) => {
                        const emp = employees.find(e => e.id === t.employee_id);
                        return (
                          <tr key={idx} className="border-b border-gray-100 last:border-0">
                            <td className="p-2 text-center font-bold text-gray-400">{idx + 1}</td>
                            <td className="p-1.5">
                              <select
                                value={t.employee_id}
                                required={idx === 0}
                                onChange={(e) => updateTraveler(idx, 'employee_id', e.target.value)}
                                className="w-full border border-gray-200 p-1.5 rounded-sm text-xs focus:outline-none bg-white"
                              >
                                <option value="">— izaberite —</option>
                                {employees.map(e => (
                                  <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text" readOnly
                                value={emp?.position || ''}
                                className="w-full border border-gray-100 p-1.5 rounded-sm text-xs bg-gray-50 text-gray-500 cursor-not-allowed"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={t.reason}
                                required={idx === 0}
                                placeholder="нпр. obilazak doma..."
                                onChange={(e) => updateTraveler(idx, 'reason', e.target.value)}
                                className="w-full border border-gray-200 p-1.5 rounded-sm text-xs focus:outline-none"
                              />
                            </td>
                            <td className="p-1.5">
                              <select
                                value={t.supervisor_id || ''}
                                onChange={(e) => updateTraveler(idx, 'supervisor_id', e.target.value)}
                                className="w-full border border-gray-200 p-1.5 rounded-sm text-xs focus:outline-none bg-white"
                              >
                                <option value="">— izaberite —</option>
                                {employees.filter(e => e.is_supervisor).map(e => (
                                  <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-1.5 text-center">
                              {idx > 0 && (
                                <button type="button" onClick={() => removeTraveler(idx)} className="text-red-400 hover:text-red-600 cursor-pointer">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Vozač */}
              <div>
                <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Возач *</label>
                <select
                  value={newRequest.driver_employee_id}
                  required
                  onChange={(e) => handleDriverChange(e.target.value)}
                  className="w-full border border-gray-300 p-2 rounded-sm bg-white text-xs font-semibold focus:outline-none"
                >
                  <option value="">— Izaberite vozača —</option>
                  {employees.filter(emp => emp.position === 'Vozač').map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                  ))}
                </select>
              </div>

              {/* Registarski broj — auto */}
              <div>
                <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Регистарски број возила</label>
                {currentUser.role === 'admin' ? (
                  <select
                    value={newRequest.vehicle_id}
                    onChange={(e) => setNewRequest({ ...newRequest, vehicle_id: e.target.value })}
                    className="w-full border border-gray-300 p-2 rounded-sm bg-white text-xs font-semibold focus:outline-none font-mono"
                  >
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.license_plate} — {v.brand} {v.model}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" readOnly
                    value={(() => { const v = vehicles.find(v => v.id === newRequest.vehicle_id); return v ? `${v.license_plate} — ${v.brand} ${v.model}` : '— izaberite vozača —'; })()}
                    className="w-full border border-gray-200 p-2 rounded-sm bg-gray-50 text-xs font-semibold text-gray-500 cursor-not-allowed font-mono"
                  />
                )}
              </div>

              {/* Planirana vremena dolaska */}
              <div className="col-span-2 grid grid-cols-2 gap-3 p-3 border border-gray-200 bg-gray-50/60 rounded-sm">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Планирани датум доласка у место путовања *</label>
                  <input
                    type="date" required
                    value={newRequest.planned_arrival_date}
                    onChange={(e) => setNewRequest({ ...newRequest, planned_arrival_date: e.target.value })}
                    className="w-full border border-gray-300 p-2 rounded-sm font-mono text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Планирано вреeмe доласка *</label>
                  <input
                    type="time" required
                    value={newRequest.planned_arrival_time}
                    onChange={(e) => setNewRequest({ ...newRequest, planned_arrival_time: e.target.value })}
                    className="w-full border border-gray-300 p-2 rounded-sm font-mono text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Датум планираног повратка *</label>
                  <input
                    type="date" required
                    value={newRequest.return_date}
                    onChange={(e) => setNewRequest({ ...newRequest, return_date: e.target.value })}
                    className="w-full border border-gray-300 p-2 rounded-sm font-mono text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Планирано вреeмe повратка *</label>
                  <input
                    type="time" required
                    value={newRequest.return_time}
                    onChange={(e) => setNewRequest({ ...newRequest, return_time: e.target.value })}
                    className="w-full border border-gray-300 p-2 rounded-sm font-mono text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3 p-3 border border-gray-200 bg-white rounded-sm">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Druga lica koja putuju</label>
                  <textarea
                    rows={2}
                    value={newRequest.other_travelers}
                    onChange={(e) => setNewRequest({ ...newRequest, other_travelers: e.target.value })}
                    placeholder="Unesite imena drugih lica koja putuju, ako postoje."
                    className="w-full border border-gray-300 p-2 rounded-sm text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Prevoz dece</label>
                  <select
                    value={newRequest.child_transport_required ? 'da' : 'ne'}
                    onChange={(e) => setNewRequest({ ...newRequest, child_transport_required: e.target.value === 'da' })}
                    className="w-full border border-gray-300 p-2 rounded-sm bg-white text-xs focus:outline-none"
                  >
                    <option value="ne">NE</option>
                    <option value="da">DA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Godina rodjenja deteta</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={newRequest.child_birth_year}
                    onChange={(e) => setNewRequest({ ...newRequest, child_birth_year: e.target.value })}
                    placeholder="npr. 2016"
                    className="w-full border border-gray-300 p-2 rounded-sm text-xs focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Razlog za put kraci od tri dana</label>
                  <textarea
                    rows={2}
                    value={newRequest.short_trip_reason}
                    onChange={(e) => setNewRequest({ ...newRequest, short_trip_reason: e.target.value })}
                    placeholder="Popuniti kada je zahtev za sluzbeno putovanje kraci od tri dana."
                    className="w-full border border-gray-300 p-2 rounded-sm text-xs focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-gray-700 mb-1 uppercase tracking-wider">Prilog</label>
                  <input
                    type="text"
                    value={newRequest.attachment_note}
                    onChange={(e) => setNewRequest({ ...newRequest, attachment_note: e.target.value })}
                    placeholder="/"
                    className="w-full border border-gray-300 p-2 rounded-sm text-xs focus:outline-none"
                  />
                </div>
              </div>

            </div>

  


            <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 mt-6">
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setEditingTripId(null);
                }}
                className="px-4 py-2 border border-gray-200 rounded-sm text-gray-700 bg-white hover:bg-gray-100 font-bold uppercase transition-colors cursor-pointer text-[10px] tracking-wide"
              >
                Otkaži
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-sm font-bold uppercase tracking-wider shadow-xs transition-colors cursor-pointer text-[10px]"
              >
                {editingTripId ? 'Sačuvaj i pošalji ponovo' : 'Podnesi zahtev na odobrenje'}
              </button>
            </div>
          </form>
        ) : isRealizing ? (
          
          // VIEW 2: TRIP REALIZATION FORM (POVRTATAK SA PUTA)
          <form onSubmit={handleSaveRealization} className="p-6 flex-1 overflow-y-auto space-y-4 bg-white" id="form-trip-realization">
            <div className="flex justify-between items-center border-b border-gray-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-gray-900 tracking-tight flex items-center gap-1.5 uppercase">
                  <Car className="w-5 h-5 text-blue-600 animate-pulse" />
                  Realizacija Službenog Putovanja — {activeTrip?.request_number}
                </h2>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">UNOS STVARNIH PODATAKA O VREMENU, TRASAMA, KILOMETRAŽI I TROŠKOVIMA PO POVRATKU SA PUTA</p>
              </div>
              <button
                type="button"
                onClick={() => setIsRealizing(false)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-sm font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
              >
                Nazad
              </button>
            </div>

            {realizationError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-red-700 font-semibold flex items-center gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{realizationError}</span>
              </div>
            )}

            {/* Split panels */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Panel A: Stvarno vreme i kilometraža */}
              <div className="border border-gray-200 p-4 rounded-sm space-y-3 bg-gray-50">
                <h3 className="font-bold text-gray-900 uppercase border-b border-gray-200 pb-1.5 text-[11px] tracking-wide">A) Vremenski i kilometražni bilans:</h3>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase tracking-wider">Stvarni datum povratka *</label>
                    <input
                      type="date"
                      required
                      value={realization.actual_return_date}
                      onChange={(e) => setRealization({ ...realization, actual_return_date: e.target.value })}
                      className="w-full border border-gray-200 p-1.5 rounded-sm font-mono bg-white text-xs focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase tracking-wider">Stvarno vreme povratka *</label>
                    <input
                      type="time"
                      required
                      value={realization.actual_return_time}
                      onChange={(e) => setRealization({ ...realization, actual_return_time: e.target.value })}
                      className="w-full border border-gray-200 p-1.5 rounded-sm font-mono bg-white text-xs focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-gray-200 pt-3 mt-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase tracking-wider font-mono">Stanje na satu na polasku (Km)</label>
                    <input
                      type="number"
                      required
                      value={realization.start_odometer}
                      onChange={(e) => setRealization({ ...realization, start_odometer: parseInt(e.target.value, 10) })}
                      className="w-full border border-gray-200 p-1.5 rounded-sm font-mono bg-white text-xs focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1 uppercase tracking-wider font-mono">Stanje na satu na povratku (Km)</label>
                    <input
                      type="number"
                      required
                      value={realization.end_odometer}
                      onChange={(e) => setRealization({ ...realization, end_odometer: parseInt(e.target.value, 10) })}
                      className="w-full border border-gray-200 p-1.5 rounded-sm font-mono bg-white text-xs focus:outline-hidden"
                    />
                  </div>
                </div>
                
                {realization.end_odometer > realization.start_odometer && (
                  <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-sm text-blue-800 font-bold text-[10px] font-mono text-center uppercase tracking-wide">
                    Razlika kilometraže (pređeno): {(realization.end_odometer - realization.start_odometer).toLocaleString()} KM
                  </div>
                )}
              </div>

              {/* Panel B: Pismeni izveštaj */}
              <div className="border border-gray-200 p-4 rounded-sm flex flex-col justify-between bg-gray-50">
                <div className="flex flex-col h-full">
                  <h3 className="font-bold text-gray-900 uppercase border-b border-gray-200 pb-1.5 text-[11px] tracking-wide mb-3">B) Pismeni izveštaj sa službenog puta:</h3>
                  <textarea
                    rows={4}
                    required
                    placeholder="Unesite pismeni izveštaj (kratak opis ishoda sastanaka, opravdanost putovanja)..."
                    value={realization.report_text}
                    onChange={(e) => setRealization({ ...realization, report_text: e.target.value })}
                    className="w-full border border-gray-200 p-2 rounded-sm bg-white text-xs font-sans focus:outline-hidden flex-1 resize-none"
                  />
                </div>
                <div className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider pt-2.5">
                  * Zakonska obaveza: Zaposleni mora priložiti kratak rezime u roku od 3 dana.
                </div>
              </div>

              {/* Panel C: Relacije puta (do 4 relacije) */}
              <div className="border border-gray-200 p-4 rounded-sm md:col-span-2 space-y-3 bg-white">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <h3 className="font-bold text-gray-900 uppercase text-[11px] tracking-wide">C) Stvarne Relacije Putovanja (Maksimalno 4):</h3>
                  <button
                    type="button"
                    onClick={handleAddRealizationRoute}
                    className="flex items-center gap-1 bg-gray-100 border border-gray-200 hover:bg-gray-200 px-2.5 py-1 rounded-sm font-bold text-[9px] uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Dodaj relaciju
                  </button>
                </div>

                <div className="space-y-2">
                  {realization.routesList.map((r, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 border border-gray-150 rounded-sm bg-gray-50 relative">
                      
                      {/* Departure select */}
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Polazno mesto</label>
                        <select
                          value={r.departure_city_id}
                          onChange={(e) => {
                            const copy = [...realization.routesList];
                            copy[idx].departure_city_id = e.target.value;
                            setRealization({ ...realization, routesList: copy });
                          }}
                          className="w-full border border-gray-200 p-1 rounded-sm text-xs bg-white font-semibold focus:outline-hidden"
                        >
                          {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>

                      {/* Arrival select */}
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Dolazno mesto</label>
                        <select
                          value={r.arrival_city_id}
                          onChange={(e) => {
                            const copy = [...realization.routesList];
                            copy[idx].arrival_city_id = e.target.value;
                            setRealization({ ...realization, routesList: copy });
                          }}
                          className="w-full border border-gray-200 p-1 rounded-sm text-xs bg-white font-semibold focus:outline-hidden"
                        >
                          {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>

                      {/* Distance */}
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5 font-mono">Udaljenost (km)</label>
                        <input
                          type="number"
                          required
                          value={r.distance_km}
                          onChange={(e) => {
                            const copy = [...realization.routesList];
                            copy[idx].distance_km = parseInt(e.target.value, 10);
                            setRealization({ ...realization, routesList: copy });
                          }}
                          className="w-full border border-gray-200 p-1 rounded-sm text-xs bg-white font-mono focus:outline-hidden"
                        />
                      </div>

                      {/* Transport type */}
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Prevozno sredstvo</label>
                        <select
                          value={r.transport_type}
                          onChange={(e) => {
                            const copy = [...realization.routesList];
                            copy[idx].transport_type = e.target.value;
                            setRealization({ ...realization, routesList: copy });
                          }}
                          className="w-full border border-gray-200 p-1 rounded-sm text-xs bg-white font-semibold focus:outline-hidden"
                        >
                          <option value="Službeno vozilo">Službeno vozilo</option>
                          <option value="Sopstveno vozilo">Sopstveno vozilo (40 RSD/km)</option>
                          <option value="Autobus">Autobus (po karti)</option>
                          <option value="Voz">Voz (po karti)</option>
                        </select>
                      </div>

                      {/* Actions */}
                      <div className="flex items-end justify-between pr-2 pb-1">
                        <div className="text-[9px] text-gray-400 font-extrabold font-mono">R.B. {r.route_order}</div>
                        <button
                          type="button"
                          onClick={() => handleRemoveRealizationRoute(idx)}
                          className="p-1 hover:bg-red-50 text-gray-400 hover:text-red-700 rounded-sm transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              </div>

              {/* Panel D: Ostali troškovi sa puta */}
              <div className="border border-gray-200 p-4 rounded-sm md:col-span-2 space-y-3 bg-gray-55/80">
                <h3 className="font-bold text-gray-900 uppercase border-b border-gray-200 pb-1.5 text-[11px] tracking-wide flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-amber-500 animate-pulse" />
                  D) Ostali troškovi i priloženi računi (Putarine, Smeštaj, Parking):
                </h3>

                {/* Expense adding frame */}
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-3 border border-gray-200 rounded-sm bg-white">
                  <div>
                    <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Vrsta troška</label>
                    <select
                      value={tempExpense.expense_type}
                      onChange={(e) => setTempExpense({ ...tempExpense, expense_type: e.target.value as ExpenseType })}
                      className="w-full border border-gray-200 p-1 rounded-sm text-xs bg-gray-50 font-semibold focus:outline-hidden"
                    >
                      <option value="toll">Putarina</option>
                      <option value="parking">Parking</option>
                      <option value="accommodation">Smeštaj (Hotel)</option>
                      <option value="food">Ishrana (biznis ručak)</option>
                      <option value="communication">Komunikacija</option>
                      <option value="other">Ostalo / Drugo</option>
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5">Opis računa *</label>
                    <input
                      type="text"
                      placeholder="npr. Putarina BG-Pojate"
                      value={tempExpense.description}
                      onChange={(e) => setTempExpense({ ...tempExpense, description: e.target.value })}
                      className="w-full border border-gray-200 p-1 rounded-sm text-xs bg-gray-50 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-0.5 font-mono">Iznos računa *</label>
                    <input
                      type="number"
                      placeholder="RSD"
                      value={tempExpense.amount || ''}
                      onChange={(e) => setTempExpense({ ...tempExpense, amount: parseInt(e.target.value, 10) })}
                      className="w-full border border-gray-200 p-1 rounded-sm text-xs font-mono bg-gray-50 focus:outline-hidden"
                    />
                  </div>

                  {/* Receipt checkbox */}
                  <div className="flex items-center gap-1.5 pt-4 justify-center">
                    <input
                      type="checkbox"
                      id="receipt-attached"
                      checked={tempExpense.receiptAttached}
                      onChange={(e) => setTempExpense({ ...tempExpense, receiptAttached: e.target.checked })}
                      className="w-3.5 h-3.5 rounded-sm border-gray-350 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <label htmlFor="receipt-attached" className="text-[10px] font-bold text-gray-650 cursor-pointer select-none uppercase tracking-wide">Sken priložen</label>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleAddTempExpense}
                      className="w-full bg-gray-900 text-white font-bold p-1.5 rounded-sm text-[9px] uppercase tracking-wider hover:bg-black transition-colors cursor-pointer"
                    >
                      Dodaj u listu
                    </button>
                  </div>
                </div>

                {/* List of currently added expenses */}
                {realization.expensesList.length > 0 ? (
                  <div className="border border-gray-250 bg-white rounded-sm divide-y divide-gray-150 text-[11px]">
                    {realization.expensesList.map((exp, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2.5 hover:bg-gray-50">
                        <div className="flex items-center gap-2">
                          <span className="capitalize px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-sm text-[8px] font-bold uppercase tracking-wider">
                            {exp.expense_type === 'toll' ? 'Putarina' :
                             exp.expense_type === 'parking' ? 'Parking' :
                             exp.expense_type === 'accommodation' ? 'Smeštaj' : 'Ostalo'}
                          </span>
                          <span className="font-bold text-gray-800">{exp.description}</span>
                          {exp.receipt_path && <span className="text-[8px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 border border-blue-100 rounded-sm uppercase tracking-wider">📄 Skeniran</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold font-mono text-gray-900">{exp.amount.toLocaleString()} {exp.currency}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveRealizationExpense(idx)}
                            className="p-1 hover:bg-red-50 rounded-sm text-gray-400 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-gray-400 italic font-semibold">Nema unetih pratećih troškova za ovo putovanje.</div>
                )}
              </div>

            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 mt-6">
              <button
                type="button"
                onClick={() => setIsRealizing(false)}
                className="px-4 py-2 border border-gray-250 bg-white text-gray-700 rounded-sm font-bold uppercase tracking-wider text-[10px] hover:bg-gray-50 cursor-pointer"
              >
                Otkaži
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm font-bold uppercase tracking-wider text-[10px] shadow-xs cursor-pointer"
              >
                Potvrdi i pošalji na konačni obračun
              </button>
            </div>
          </form>
        ) : (
          
          // VIEW 3: ACTIVE DETAILED VIEW (ERP STYLE CARD WITH OPERATIONS)
          activeTrip ? (
            <div className="flex-1 flex flex-col h-full bg-white overflow-hidden animate-fade-in" id="trip-detail-card">
              
              {/* Dynamic Toolbar / Action ribbon */}
              <div className="p-3 border-b border-gray-200 bg-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-gray-700 text-[10px] uppercase tracking-wider">Operativni akcioni ribbon:</span>
                  <div className="h-4 w-[1px] bg-gray-300"></div>
                  
                  {/* Realization button for employees when approved */}
                  {activeTrip.status === 'approved' && (
                    <button
                      onClick={handleOpenRealization}
                      id="action-realization-btn"
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm font-bold text-[10px] uppercase tracking-wide shadow-xs transition-colors cursor-pointer"
                    >
                      <Car className="w-3.5 h-3.5" />
                      Popuni podatke sa puta (Povratak)
                    </button>
                  )}

                  {canEditSelectedTrip && (
                    <button
                      onClick={() => {
                        setEditingTripId(activeTrip.id);
                        setIsCreating(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-sm font-bold text-[10px] uppercase tracking-wide shadow-xs transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Izmeni zahtev
                    </button>
                  )}

                  {/* Print preview trigger */}
                  {activeTrip && (
                    <button
                      onClick={() => {
                        onSelectTripForPrint(activeTrip.id);
                        onNavigateTo('print');
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-gray-900 hover:bg-black text-white rounded-sm font-bold text-[10px] uppercase tracking-wide shadow-xs transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Pregled i štampa obrasca
                    </button>
                  )}
                </div>

                {/* Admin Approval / Rejection Controls */}
                {currentUser.role === 'admin' && activeTrip.status === 'pending' && (
                  <div className="flex items-center gap-1.5 w-full sm:w-auto">
                    <button
                      onClick={() => handleAdminApproval(activeTrip.id, 'approve')}
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm font-bold text-[10px] uppercase tracking-wide shadow-xs transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Odobri put
                    </button>
                    <button
                      onClick={() => handleAdminApproval(activeTrip.id, 'revise', 'Vraćeno na dopunu od strane administratora.')}
                      className="flex items-center gap-1 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-sm font-bold text-[10px] uppercase tracking-wide shadow-xs transition-colors cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Vrati na dopunu
                    </button>
                    <button
                      onClick={() => handleAdminApproval(activeTrip.id, 'reject', 'Odbijeno od strane administratora.')}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-sm font-bold text-[10px] uppercase tracking-wide shadow-xs transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Odbij nalog
                    </button>
                  </div>
                )}

                {/* Finalize computation by admin */}
                {currentUser.role === 'admin' && activeTrip.status === 'completed' && activeCalc && !activeCalc.is_finalized && (
                  <button
                    onClick={handleFinalizeCalculation}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-sm font-bold text-[10px] uppercase tracking-wider shadow-xs transition-colors cursor-pointer animate-pulse"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Knjigovodstveno potpiši i zaključi obračun
                  </button>
                )}
              </div>

              {/* Work Desk Details Panel */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                
                {/* 1. Header block */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-gray-200 pb-3">
                  <div>
                    <span className="font-mono text-[9px] font-bold text-gray-400 uppercase tracking-wider">ORGANIZACIJA SISTEM — PUTNI NALOG</span>
                    <h1 className="text-sm font-bold text-gray-900 font-mono tracking-tight flex items-center gap-1.5 mt-0.5">
                      {activeTrip.request_number}
                    </h1>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider">Status:</span>
                    <span className={`inline-flex px-2 py-0.5 rounded-sm text-[9px] font-bold border uppercase tracking-wider mt-0.5 ${
                      activeTrip.status === 'completed' ? 'bg-green-50 text-green-755 border-green-200' :
                      activeTrip.status === 'needs_revision' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                      activeTrip.status === 'approved' ? 'bg-blue-50 text-blue-755 border-blue-200' :
                      activeTrip.status === 'pending' ? 'bg-amber-50 text-amber-755 border-amber-200 animate-pulse' :
                      'bg-red-50 text-red-755 border-red-200'
                    }`}>
                      {activeTrip.status === 'completed' ? 'Završen / Obračen' :
                       activeTrip.status === 'needs_revision' ? 'Vraćen na dopunu' :
                       activeTrip.status === 'approved' ? 'Odobren službeni put' :
                       activeTrip.status === 'pending' ? 'Čeka odobrenje' : 'Odbijen'}
                    </span>
                  </div>
                </div>

                {/* 2. Employee & Vehicle profile block */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Zaposleni card */}
                  <div className="border border-gray-200 p-4 rounded-sm bg-gray-50 space-y-2">
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1 border-b border-gray-200 pb-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                      Zaposleno lice (Profil):
                    </div>
                    {activeEmployee ? (
                      <>
                        <div className="font-bold text-gray-900 text-xs">{activeEmployee.first_name} {activeEmployee.last_name}</div>
                        <div className="text-gray-600 font-semibold text-[11px]">{activeEmployee.position} | {activeEmployee.department}</div>
                        <div className="font-mono text-[10px] text-gray-400 font-semibold">JMBG: {activeEmployee.employee_id} | Račun: {activeEmployee.bank_account}</div>
                      </>
                    ) : (
                      <div className="text-gray-400 italic">Podaci o zaposlenom nisu na raspolaganju.</div>
                    )}
                  </div>

                  {/* Vozilo card */}
                  <div className="border border-gray-200 p-4 rounded-sm bg-gray-50 space-y-2">
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1 border-b border-gray-200 pb-1.5">
                      <Car className="w-3.5 h-3.5 text-gray-400" />
                      Vozilo (Vozni Park):
                    </div>
                    {activeVehicle ? (
                      <>
                        <div className="font-bold text-gray-900 text-xs">{activeVehicle.brand} {activeVehicle.model}</div>
                        <div className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-sm px-1.5 py-0.5 w-fit uppercase tracking-wider">
                          {activeVehicle.license_plate}
                        </div>
                        <div className="text-gray-500 font-mono text-[10px] font-semibold">Pogon: {activeVehicle.fuel_type} | Trenutni kilometar sat: {activeVehicle.current_odometer.toLocaleString()} km</div>
                      </>
                    ) : (
                      <div className="text-slate-400 italic">Podaci o vozilu nisu na raspolaganju.</div>
                    )}
                  </div>

                </div>

                {/* 3. Trip planned parameters card */}
                <div className="border border-gray-200 rounded-sm p-4 bg-white space-y-3">
                  <h3 className="font-bold text-gray-900 uppercase tracking-wide border-b border-gray-200 pb-1.5 text-[11px]">Parametri službenog naloga (Planirani put):</h3>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Planirani polazak:</span>
                      <span className="font-mono font-bold text-gray-800">{activeTrip.departure_date} @ {activeTrip.departure_time}č</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Planirani povratak:</span>
                      <span className="font-mono font-bold text-gray-800">{activeTrip.return_date} @ {activeTrip.return_time}č</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Odobrena akontacija:</span>
                      <span className="font-mono font-bold text-blue-700">{activeTrip.advance_amount.toLocaleString()} RSD</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Konto / Šifra troška:</span>
                      <span className="font-mono font-bold bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded-sm border border-gray-200">{activeTrip.funding_code || '/'}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-200 text-gray-800 space-y-1">
                    <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Svrha službenog zadatka:</span>
                    <p className="font-sans italic bg-gray-50 p-3 border border-gray-150 rounded-sm leading-relaxed text-xs font-semibold text-gray-700">"{activeTrip.purpose}"</p>
                  </div>

                  {/* Prikaz novih detalja zahteva (Odeljenje, vozač, planirano vreme dolaska, spisak stručnih radnika, druga lica, prevoz dece) */}
                  <div className="pt-3 border-t border-gray-150 grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] bg-blue-50/20 p-3 rounded-sm border border-blue-100">
                    <div>
                      <span className="block text-blue-900 font-bold uppercase text-[9px] tracking-wider">Odeljenje (Gradska Opština):</span>
                      <span className="font-bold text-blue-950 text-xs">{activeTrip.department_name || 'Nije definisano'}</span>
                      <span className="block text-gray-500 font-semibold text-[10px] mt-0.5">{activeTrip.department_address || 'Nema adrese'}</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Vozač i Planirano vreme dolaska:</span>
                      <span className="font-bold text-gray-800">
                        {(() => {
                          const drv = employees.find(e => e.id === activeTrip.driver_employee_id);
                          return drv ? `${drv.first_name} ${drv.last_name}` : 'Nije navedeno';
                        })()}
                      </span>
                      <span className="block text-gray-500 font-semibold text-[10px] mt-0.5">Dolazak: <b className="font-mono">{activeTrip.planned_arrival_time || '08:00'}č</b> | Povratak: <b className="font-mono">{activeTrip.return_time || '16:00'}č</b></span>
                    </div>

                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Relacija Službenog Puta:</span>
                      <span className="font-bold text-gray-900">{activeTrip.route_relation || 'Nije uneta'}</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Radno Mesto Službenika:</span>
                      <span className="font-bold text-gray-850">{activeTrip.employee_position || 'Nije definisano'}</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Saglasnost rukovodioca:</span>
                      <span className="inline-flex px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase bg-green-100 text-green-850">
                        DA - Postoji saglasnost (Nalog je aktivan)
                      </span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Druga lica koja putuju:</span>
                      <span className="font-bold text-gray-900">{activeTrip.other_travelers || 'Nema'}</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Prevoz dece:</span>
                      <span className="font-bold text-gray-900">
                        {activeTrip.child_transport_required ? `DA${activeTrip.child_birth_year ? ` - godiste ${activeTrip.child_birth_year}` : ''}` : 'NE'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Razlog za put kraci od tri dana:</span>
                      <span className="font-bold text-gray-900">{activeTrip.short_trip_reason || '/'}</span>
                    </div>
                    <div>
                      <span className="block text-gray-400 font-bold uppercase text-[9px] tracking-wider">Prilog:</span>
                      <span className="font-bold text-gray-900">{activeTrip.attachment_note || '/'}</span>
                    </div>
                  </div>

                  {activeTrip.admin_notes && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-sm text-blue-800 text-[11px] leading-relaxed font-semibold">
                      <b className="uppercase tracking-wider text-[9px] text-blue-700 block mb-0.5">Komentar nalogodavca (Admin):</b> {activeTrip.admin_notes}
                    </div>
                  )}
                </div>

                {/* 4. ACTUALS AND COMPUTED COSTS SHEET (If completed/calculated) */}
                {activeCalc && (
                  <div className="border border-gray-300 rounded-sm p-4 bg-gray-50 space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-300 pb-2">
                      <h3 className="font-bold text-gray-900 uppercase tracking-wide text-xs">
                        📊 DNEVNIČKI OBRAČUN I TROŠKOVI (Putni Račun)
                      </h3>
                      {activeCalc.is_finalized ? (
                        <span className="px-2 py-0.5 bg-green-100 text-green-800 border border-green-300 rounded-sm font-bold uppercase text-[9px] tracking-wider">
                          Knjigovodstveno Zatvoreno
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-sm font-bold uppercase text-[9px] tracking-wider animate-pulse">
                          Čeka Potpis i Likvidaciju
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Odometer & Hours info */}
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">A) Vremenska realizacija i kilometraža:</div>
                        <div className="bg-white p-3 border border-gray-200 rounded-sm space-y-1 font-mono text-[11px]">
                          <div>Stvarni polazak: <b className="text-gray-800">{activeCalc.departure_datetime}</b></div>
                          <div>Stvarni povratak: <b className="text-gray-800">{activeCalc.return_datetime}</b></div>
                          <div className="text-blue-700 font-bold border-t border-gray-150 pt-1.5 mt-1.5">
                            Ukupno sati: {activeCalc.total_hours}č | Obračunato dnevnica: {activeCalc.total_days}
                          </div>
                        </div>
                      </div>

                      {/* Travel report block */}
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">B) Sažeti izveštaj zaposlenog:</div>
                        <div className="bg-white p-3 border border-gray-200 rounded-sm italic text-gray-700 font-sans min-h-[60px] leading-relaxed text-[11px] font-semibold">
                          "{activeCalc.report_text}"
                        </div>
                      </div>

                    </div>

                    {/* Cost Breakdown Sheet */}
                    <div className="space-y-1.5 pt-3 border-t border-gray-300">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">C) Finansijska rekapitulacija i likvidacija naloga:</div>
                      
                      <div className="bg-white border border-gray-200 rounded-sm overflow-hidden divide-y divide-gray-150 text-xs font-sans">
                        
                        {/* Row 1: Allowances */}
                        <div className="flex justify-between p-2.5 hover:bg-gray-50 text-gray-700">
                          <span className="font-medium">1. Obračun dnevnica ({activeCalc.total_days} x {activeCalc.daily_allowance_rate.toLocaleString()} RSD):</span>
                          <span className="font-mono font-bold text-gray-900">{activeCalc.total_allowance.toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD</span>
                        </div>

                        {/* Row 2: Transport cost */}
                        <div className="flex justify-between p-2.5 hover:bg-gray-50 text-gray-700">
                          <span className="font-medium">2. Refundacija prevoza (sopstveno vozilo 40 RSD/km):</span>
                          <span className="font-mono font-bold text-gray-900">{activeCalc.total_transport_cost.toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD</span>
                        </div>

                        {/* Row 3: Receipts other costs */}
                        <div className="flex justify-between p-2.5 hover:bg-gray-50 text-gray-700">
                          <span className="font-medium">3. Ostali troškovi po računima (Smeštaj, putarine, parking):</span>
                          <span className="font-mono font-bold text-gray-900">{activeCalc.total_other_costs.toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD</span>
                        </div>

                        {/* Row 4: Grand total */}
                        <div className="flex justify-between p-3 bg-gray-50 text-gray-900 font-bold border-t border-gray-200">
                          <span className="uppercase tracking-wider text-[10px]">Sveukupni troškovi (1+2+3):</span>
                          <span className="font-mono font-extrabold text-blue-700 text-sm">{activeCalc.grand_total.toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD</span>
                        </div>

                        {/* Row 5: Advance */}
                        <div className="flex justify-between p-2.5 text-gray-500 font-mono text-[11px]">
                          <span>Isplaćena akontacija (-) :</span>
                          <span className="font-bold">{activeTrip.advance_amount.toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD</span>
                        </div>

                        {/* Row 6: Final payout balance */}
                        <div className={`flex justify-between p-3 font-bold border-t border-gray-200 ${
                          activeCalc.final_amount >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-850'
                        }`}>
                          <span className="uppercase tracking-wider text-[10px]">
                            {activeCalc.final_amount >= 0 ? 'Konačan iznos za isplatu (Zaposlenom):' : 'Konačan iznos za povraćaj (U blagajnu):'}
                          </span>
                          <span className="font-mono font-extrabold text-sm">
                            {Math.abs(activeCalc.final_amount).toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD
                          </span>
                        </div>

                      </div>
                    </div>

                  </div>
                )}

              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8">
              <Clock className="w-12 h-12 text-gray-300 animate-pulse mb-3" />
              <div className="font-bold uppercase tracking-wider text-[11px]">Nema selektovanih putnih naloga.</div>
              <p className="text-[11px] text-gray-400 mt-1 font-semibold">Molimo izaberite nalog iz liste sa leve strane ili kreirajte novi.</p>
            </div>
          )
        )}

      </div>

    </div>
  );
}
