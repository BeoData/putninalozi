/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  employee_id: string;
  department: string;
  position: string;
  bank_account: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  is_active: boolean;
  is_supervisor: boolean; // Rukovodilac / neposredni rukovodilac
  system_access?: boolean;
  system_email?: string;
  system_role?: 'admin' | 'employee';
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  license_plate: string;
  year: number;
  fuel_type: 'dizel' | 'benzin' | 'tng' | 'elektricno';
  fuel_consumption: number; // l/100km
  initial_odometer: number;
  current_odometer: number;
  is_owned: boolean;
  lease_company?: string;
  insurance_expiry?: string;
  is_active: boolean;
}

export interface City {
  id: string;
  name: string;
  postal_code: string;
  country: string;
  region: string;
  is_active: boolean;
}

export interface Route {
  id: string;
  departure_city_id: string;
  arrival_city_id: string;
  distance_km: number;
  estimated_travel_time: number; // u satima
  route_description: string;
  is_active: boolean;
}

export interface Company {
  id: string;
  name: string;
  pib: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  contact_person: string;
  is_partner: boolean;
  is_active: boolean;
}

export interface AllowanceRate {
  id: string;
  country: string;
  currency: string;
  daily_allowance: number;
  accommodation_allowance?: number;
  valid_from: string;
  valid_to?: string;
  is_active: boolean;
}

export interface Department {
  id: string;
  name: string;
  address: string;
  is_active: boolean;
}

export type TripStatus = 'draft' | 'pending' | 'needs_revision' | 'approved' | 'rejected' | 'completed' | 'cancelled';

export interface TripTraveler {
  employee_id: string;
  reason: string;
  supervisor_id?: string; // ID neposrednog rukovodioca koji daje saglasnost
}

export interface TripRequest {
  id: string;
  request_number: string; // Format: PN-YYYY-MM-XXXXX
  employee_id: string;
  employee_position?: string;
  vehicle_id: string;
  destination_id: string;
  route_relation?: string;
  purpose: string;
  other_travelers?: string;
  child_transport_required?: boolean;
  child_birth_year?: string;
  short_trip_reason?: string;
  attachment_note?: string;
  departure_date: string;
  return_date: string;
  departure_time: string;
  return_time: string;
  status: TripStatus;
  admin_notes?: string;
  approved_by?: string;
  approved_at?: string;
  funding_code?: string;
  advance_amount: number;
  created_by: string;
  created_at: string;
  department_id?: string;
  department_name?: string;
  department_address?: string;
  driver_employee_id?: string;
  planned_arrival_time?: string;
  planned_arrival_date?: string;
  travelers_json?: string;
}

export interface TripRoute {
  id: string;
  trip_request_id: string;
  route_order: number; // 1 to 4
  departure_city_id: string;
  arrival_city_id: string;
  distance_km: number;
  transport_type: string;
  start_odometer?: number;
  end_odometer?: number;
  actual_departure?: string; // YYYY-MM-DD HH:MM
  actual_arrival?: string; // YYYY-MM-DD HH:MM
  notes?: string;
}

export type ExpenseType = 'toll' | 'parking' | 'accommodation' | 'food' | 'communication' | 'other';

export interface TripExpense {
  id: string;
  trip_request_id: string;
  expense_type: ExpenseType;
  expense_date: string;
  description: string;
  amount: number;
  currency: string;
  receipt_path?: string;
  is_approved: boolean;
  notes?: string;
}

export interface TripCalculation {
  id: string;
  trip_request_id: string;
  departure_datetime: string; // YYYY-MM-DD HH:MM
  return_datetime: string; // YYYY-MM-DD HH:MM
  total_hours: number;
  total_days: number;
  daily_allowance_rate: number;
  total_allowance: number;
  total_transport_cost: number;
  total_other_costs: number;
  grand_total: number;
  final_amount: number;
  attachments_count: number;
  report_text?: string;
  is_finalized: boolean;
  finalized_at?: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  table_name: string;
  record_id: string;
  record_display: string;
  old_values?: string;
  new_values?: string;
  created_at: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  role: 'admin' | 'employee';
  employee_id?: string; // linked employee
}
