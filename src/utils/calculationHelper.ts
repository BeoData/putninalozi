/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TripRequest, Vehicle } from '../types';

/**
 * Calculates travel allowance (dnevnice) based on official Serbian accounting standards:
 * - Single-day trip:
 *   - Less than 8 hours: 0 dnevnica
 *   - 8 to 12 hours: 0.5 dnevnica (polovina dnevnice)
 *   - 12 to 24 hours: 1.0 dnevnica (cela dnevnica)
 * - Multi-day trip:
 *   - Each full 24-hour period = 1.0 dnevnica
 *   - The remaining hours (total_hours % 24) are calculated as:
 *     - less than 8 hours: 0 additional dnevnica
 *     - 8 to 12 hours: 0.5 additional dnevnica
 *     - 12 to 24 hours: 1.0 additional dnevnica
 */
export function calculateSerbianAllowance(
  departureStr: string, // YYYY-MM-DD HH:MM
  returnStr: string,    // YYYY-MM-DD HH:MM
  dailyRate: number     // e.g. 3000 RSD
): {
  totalHours: number;
  allowanceDays: number;
  totalAllowance: number;
  breakdown: string;
} {
  try {
    const dep = new Date(departureStr.replace(' ', 'T'));
    const ret = new Date(returnStr.replace(' ', 'T'));
    
    if (isNaN(dep.getTime()) || isNaN(ret.getTime())) {
      return { totalHours: 0, allowanceDays: 0, totalAllowance: 0, breakdown: 'Nevažeći datumi' };
    }

    const diffMs = ret.getTime() - dep.getTime();
    if (diffMs <= 0) {
      return { totalHours: 0, allowanceDays: 0, totalAllowance: 0, breakdown: 'Vreme povratka mora biti nakon polaska' };
    }

    const totalHours = Math.ceil(diffMs / (1000 * 60 * 60)); // Round hours up to nearest hour
    
    let allowanceDays = 0;
    let breakdown = '';

    if (totalHours <= 24) {
      // Single-day calculation
      if (totalHours < 8) {
        allowanceDays = 0;
        breakdown = `Trajanje: ${totalHours}č (< 8č) = Bez dnevnice`;
      } else if (totalHours >= 8 && totalHours <= 12) {
        allowanceDays = 0.5;
        breakdown = `Trajanje: ${totalHours}č (8č-12č) = Pola dnevnice (0.5)`;
      } else {
        allowanceDays = 1.0;
        breakdown = `Trajanje: ${totalHours}č (> 12č) = Cela dnevnica (1.0)`;
      }
    } else {
      // Multi-day calculation
      const fullDays = Math.floor(totalHours / 24);
      const remainderHours = totalHours % 24;
      
      let remainderAllowance = 0;
      let remainderText = 'bez dodatka';

      if (remainderHours < 8) {
        remainderAllowance = 0;
        remainderText = `ostatak ${remainderHours}č (< 8č) = 0`;
      } else if (remainderHours >= 8 && remainderHours <= 12) {
        remainderAllowance = 0.5;
        remainderText = `ostatak ${remainderHours}č (8č-12č) = +0.5`;
      } else {
        remainderAllowance = 1.0;
        remainderText = `ostatak ${remainderHours}č (> 12č) = +1.0`;
      }

      allowanceDays = fullDays + remainderAllowance;
      breakdown = `${fullDays} punih dana (${fullDays} x 24č) + ${remainderText} = ${allowanceDays} dnevnica`;
    }

    const totalAllowance = allowanceDays * dailyRate;

    return {
      totalHours,
      allowanceDays,
      totalAllowance,
      breakdown
    };
  } catch (error) {
    return { totalHours: 0, allowanceDays: 0, totalAllowance: 0, breakdown: 'Greška u obračunu' };
  }
}

/**
 * Checks if a vehicle is available for a given time range, excluding cancelled/rejected requests
 */
export function isVehicleAvailable(
  vehicleId: string,
  startDateStr: string, // YYYY-MM-DD
  endDateStr: string,   // YYYY-MM-DD
  tripRequests: TripRequest[],
  excludeTripId?: string
): boolean {
  if (!vehicleId) return true;

  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  return !tripRequests.some(trip => {
    if (trip.vehicle_id !== vehicleId) return false;
    if (trip.id === excludeTripId) return false;
    if (trip.status === 'cancelled' || trip.status === 'rejected') return false;

    const tripStart = new Date(trip.departure_date);
    const tripEnd = new Date(trip.return_date);

    // Check overlap: (StartA <= EndB) and (EndA >= StartB)
    return start <= tripEnd && end >= tripStart;
  });
}

/**
 * Generates a unique request number for travel orders (Format: PN-YYYY-MM-XXXXX)
 */
export function generateRequestNumber(
  createdDateStr: string, // YYYY-MM-DD
  tripRequests: TripRequest[]
): string {
  const date = new Date(createdDateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  // Find how many requests exist in this month & year
  const prefix = `PN-${year}-${month}-`;
  const thisMonthRequests = tripRequests.filter(trip => 
    trip.request_number.startsWith(prefix)
  );

  let maxSeq = 0;
  thisMonthRequests.forEach(trip => {
    const parts = trip.request_number.split('-');
    if (parts.length === 4) {
      const seq = parseInt(parts[3], 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  });

  const nextSeq = maxSeq + 1;
  const seqStr = String(nextSeq).padStart(5, '0');
  
  return `${prefix}${seqStr}`;
}
