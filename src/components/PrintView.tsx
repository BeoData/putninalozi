/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TripRequest, TripTraveler, Employee, Vehicle, City, Company, TripRoute, TripExpense, TripCalculation, Department } from '../types';
import { Printer, FileText, Search, ShieldAlert, ArrowLeft } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface PrintViewProps {
  tripRequests: TripRequest[];
  employees: Employee[];
  vehicles: Vehicle[];
  cities: City[];
  companies: Company[];
  departments?: Department[];
  tripRoutes: TripRoute[];
  tripExpenses: TripExpense[];
  tripCalculations: TripCalculation[];
  onBack?: () => void;
  initialSelectedTripId?: string;
}

export default function PrintView({
  tripRequests,
  employees,
  vehicles,
  cities,
  companies,
  departments = [],
  tripRoutes,
  tripExpenses,
  tripCalculations,
  onBack,
  initialSelectedTripId
}: PrintViewProps) {
  const [selectedTripId, setSelectedTripId] = useState<string>(initialSelectedTripId || '');
  const [searchNumber, setSearchNumber] = useState('');
  const [printType, setPrintType] = useState<'filled' | 'blank'>('filled');
  const [printTarget, setPrintTarget] = useState<'all' | 'zahtev' | 'nalog'>('zahtev');
  const [searchError, setSearchError] = useState('');

  // Editable headers matching Serbian images perfectly
  const [employerName, setEmployerName] = useState('GRADSKI CENTAR ZA SOCIJALNI RAD');
  const [employerAddress, setEmployerAddress] = useState('U BEOGRADU, UL. RUSKA BR. 4');
  const [customDocNumber, setCustomDocNumber] = useState('');
  const [customDocDate, setCustomDocDate] = useState('');

  // Serbian format date helper (DD.MM.YYYY.)
  const formatSerbianDate = (dateStr: string): string => {
    if (!dateStr) return '__________';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}.${parts[1]}.${parts[0]}.`;
    }
    return dateStr;
  };

  // Helper to format full datetime Serbian style (DD.MM.YYYY. u HH:MM)
  const formatSerbianDateTime = (dateTimeStr: string): { date: string; time: string } => {
    if (!dateTimeStr) return { date: '__________', time: '____' };
    const parts = dateTimeStr.split(' ');
    if (parts.length === 2) {
      const dParts = parts[0].split('-');
      const d = dParts.length === 3 ? `${dParts[2]}.${dParts[1]}.${dParts[0]}.` : parts[0];
      return { date: d, time: parts[1] };
    }
    // Try splits by 'T' if ISO
    const partsT = dateTimeStr.split('T');
    if (partsT.length === 2) {
      const dParts = partsT[0].split('-');
      const d = dParts.length === 3 ? `${dParts[2]}.${dParts[1]}.${dParts[0]}.` : partsT[0];
      const t = partsT[1].substring(0, 5);
      return { date: d, time: t };
    }
    return { date: dateTimeStr, time: '____' };
  };

  // Handle searching by order number (e.g. PN-2026-05-00001)
  const handleSearchPrint = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    const found = tripRequests.find(tr => 
      tr.request_number.toLowerCase().trim() === searchNumber.toLowerCase().trim()
    );
    if (found) {
      setSelectedTripId(found.id);
      setPrintType('filled');
    } else {
      setSearchError('Putni nalog sa unetim brojem nije pronađen. Molimo proverite format (npr. PN-2026-05-00001).');
    }
  };

  // Select standard travel order from list
  const currentTrip = tripRequests.find(tr => tr.id === selectedTripId);
  const currentEmployee = currentTrip ? employees.find(e => e.id === currentTrip.employee_id) : null;
  const currentVehicle = currentTrip ? vehicles.find(v => v.id === currentTrip.vehicle_id) : null;
  const currentDestination = currentTrip ? cities.find(c => c.id === currentTrip.destination_id) : null;
  const currentRoutes = currentTrip ? tripRoutes.filter(r => r.trip_request_id === currentTrip.id) : [];
  const currentExpenses = currentTrip ? tripExpenses.filter(e => e.trip_request_id === currentTrip.id) : [];
  const currentCalculation = currentTrip ? tripCalculations.find(c => c.trip_request_id === currentTrip.id) : null;

  // Parse travelers_json — višestruki stručni radnici
  const parsedTravelers: TripTraveler[] = (() => {
    if (!currentTrip?.travelers_json) {
      // fallback: prikaz primarnog zaposlenog
      return currentTrip ? [{ employee_id: currentTrip.employee_id, reason: currentTrip.purpose }] : [];
    }
    try {
      return JSON.parse(currentTrip.travelers_json) as TripTraveler[];
    } catch {
      return [{ employee_id: currentTrip.employee_id, reason: currentTrip.purpose }];
    }
  })();

  // Broj praznih redova do 4 ukupno
  const emptyTravelerRows = Math.max(0, 4 - parsedTravelers.length);

  // Header and reference defaults
  const activeDocNumber = customDocNumber || (currentTrip ? currentTrip.request_number : '160-3/397');
  const activeDocDate = customDocDate ? formatSerbianDate(customDocDate) : (currentTrip ? formatSerbianDate(currentTrip.created_at.split('T')[0]) : '07.05.2026.');

  const [isPdfGenerating, setIsPdfGenerating] = useState(false);

  const exportToPDF = async () => {
    setIsPdfGenerating(true);
    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });
      const pageIds: string[] = [];
      if (printTarget === 'zahtev' || printTarget === 'all') {
        pageIds.push('page-zahtev');
      }
      if (printTarget === 'nalog' || printTarget === 'all') {
        pageIds.push('page-nalog');
        pageIds.push('page-izvestaj');
        pageIds.push('page-racun');
      }

      let renderedCount = 0;
      for (let i = 0; i < pageIds.length; i++) {
        const pageId = pageIds[i];
        const element = document.getElementById(pageId);
        if (!element) continue;

        // Render A4 elements into sharp canvases
        const canvas = await html2canvas(element, {
          scale: 2, // 2x scale for high crispness
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.9);

        if (renderedCount > 0) {
          pdf.addPage();
        }
        renderedCount++;

        // Add 210mm x 297mm full page image
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      const cleanNum = activeDocNumber.replace(/[\/\\?%*:|"<>]/g, '_');
      const fileName = `Putni_Nalog_${cleanNum || 'blank'}.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Došlo je do greške prilikom generisanja PDF dokumenta.');
    } finally {
      setIsPdfGenerating(false);
    }
  };

  const triggerPrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-sans text-xs text-slate-800" id="print-view-container">
      {/* Dynamic styles to handle rotation, notebook lines background and exact print layout */}
      <style>{`
        .vertical-text {
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          white-space: nowrap;
          text-align: center;
        }
        .notebook-lines {
          background: repeating-linear-gradient(to bottom, transparent, transparent 27px, #e2e8f0 27px, #e2e8f0 28px) !important;
          background-size: 100% 28px !important;
          line-height: 28px !important;
        }
        @page {
          size: A4 portrait;
          margin: 0 !important;
        }
        @media print {
          /* Hide all application chrome, sidebar and print control panel */
          .print-hidden,
          #desktop-chrome header,
          #desktop-chrome aside,
          #desktop-chrome footer {
            display: none !important;
          }
          
          /* Force standard window body overflow and size resets */
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            min-height: initial !important;
            max-height: initial !important;
            overflow: visible !important;
            background-color: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          /* Flatten all wrapper components in React layout tree to allow normal multi-page flow */
          #root, #desktop-chrome, #desktop-chrome main, #print-view-container, #print-scroll-pane {
            height: auto !important;
            min-height: initial !important;
            max-height: initial !important;
            overflow: visible !important;
            position: relative !important;
            top: 0 !important;
            left: 0 !important;
            width: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }

          #print-layout-inner {
            display: block !important;
            gap: 0 !important;
            space-y: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 210mm !important;
            background: white !important;
          }

          /* Force each A4 printable page setup */
          .print-page, .print-page-no-break {
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 20mm !important;
            width: 210mm !important;
            height: 297mm !important;
            box-sizing: border-box !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            background: white !important;
            color: black !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            position: relative !important;
          }

          .print-page-no-break {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          /* Adjust padding slightly for page 3 to comfortably fit large table */
          #page-racun {
            padding: 15mm !important;
          }

          /* Strip out non-essential background graphics and colors during print */
          .bg-slate-50, .bg-slate-100, .bg-slate-200, .bg-slate-400, .bg-slate-500,
          .bg-gray-50, .bg-gray-100, .bg-gray-150, .bg-gray-200,
          .bg-emerald-50, .bg-red-50, .bg-blue-50 {
            background-color: transparent !important;
            background-image: none !important;
          }

          /* Explicitly remove the highlight backgrounds on total calculation rows */
          tr.bg-emerald-50, tr.bg-red-50, td.bg-gray-100, td.bg-gray-150 {
            background-color: transparent !important;
            background: none !important;
          }

          /* Force solid black lines for the putni nalog borders & high contrast text */
          table, th, td {
            border-color: black !important;
          }

          .text-slate-800, .text-slate-700, .text-slate-600, .text-slate-500,
          .text-gray-800, .text-gray-700, .text-gray-600, .text-gray-500,
          .text-emerald-800, .text-red-800, .text-blue-900, .text-blue-800, .text-gray-950, .text-gray-900 {
            color: black !important;
          }

          /* Keep notebook lines during printing, but render them in a clean light gray */
          .notebook-lines {
            background: repeating-linear-gradient(to bottom, transparent, transparent 27px, #94a3b8 27px, #94a3b8 28px) !important;
            background-size: 100% 28px !important;
          }
        }
      `}</style>

      {/* Top Controller Bar - Hidden when printing */}
      <div className="print-hidden p-3 bg-white border-b border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              onClick={onBack}
              className="p-1 hover:bg-slate-100 rounded-md text-slate-500 hover:text-slate-700 mr-1 cursor-pointer"
              title="Nazad na radni sto"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <Printer className="w-5 h-5 text-slate-500" />
          <div>
            <h2 className="text-base font-semibold text-slate-700 tracking-tight">CENTAR ZA ŠTAMPU (Obrazac PN/PR)</h2>
            <p className="text-[10px] text-slate-400">Generisanje identičnih obrazaca za štampu u formatu A4</p>
          </div>
        </div>

        {/* Print controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => {
              setPrintType('filled');
              if (tripRequests.length > 0 && !selectedTripId) {
                setSelectedTripId(tripRequests[0].id);
              }
            }}
            className={`px-3 py-1.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
              printType === 'filled' 
                ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Popunjen nalog
          </button>
          <button
            onClick={() => setPrintType('blank')}
            className={`px-3 py-1.5 rounded-md font-medium text-xs transition-colors cursor-pointer ${
              printType === 'blank' 
                ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Prazan obrazac (Rezervni)
          </button>

          <div className="h-6 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>

          {/* Izbor dokumenta za štampu */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-200">
            <button
              onClick={() => setPrintTarget('zahtev')}
              className={`px-2.5 py-1 rounded-sm font-bold text-[10px] uppercase transition-colors cursor-pointer ${
                printTarget === 'zahtev'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-850'
              }`}
            >
              Samo Zahtev (Obrazac 4)
            </button>
            <button
              onClick={() => setPrintTarget('nalog')}
              className={`px-2.5 py-1 rounded-sm font-bold text-[10px] uppercase transition-colors cursor-pointer ${
                printTarget === 'nalog'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-850'
              }`}
            >
              Samo Nalog i obračun
            </button>
            <button
              onClick={() => setPrintTarget('all')}
              className={`px-2.5 py-1 rounded-sm font-bold text-[10px] uppercase transition-colors cursor-pointer ${
                printTarget === 'all'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-850'
              }`}
            >
              Sve zajedno
            </button>
          </div>

          <div className="h-6 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>

          <button
            onClick={exportToPDF}
            disabled={isPdfGenerating}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium text-xs rounded-md shadow-xs transition-colors ml-auto sm:ml-0 cursor-pointer"
          >
            {isPdfGenerating ? (
              <>
                <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent inline-block"></span>
                <span>Generisanje...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Izvezi u PDF
              </>
            )}
          </button>

          <button
            onClick={triggerPrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-medium text-xs rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Štampaj (Ctrl+P)
          </button>
        </div>
      </div>

      {/* Main Split Layout: Search & Select Left, Live Document Preview Right */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Document Navigator (Hidden during actual print) */}
        <div className="print-hidden w-full md:w-80 bg-slate-100 border-r border-slate-200 p-3 overflow-y-auto space-y-4">
          
          {/* Podešavanje Zaglavlja */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-2.5">
            <h3 className="font-semibold text-slate-700 text-xs flex items-center gap-1.5 border-b pb-1.5 uppercase tracking-wider">
              <span>⚙️ Zaglavlje i Broj</span>
            </h3>
            <div className="space-y-2 text-[11px]">
              <div>
                <label className="block text-slate-500 font-bold mb-0.5 uppercase">Naziv Poslodavca:</label>
                <input
                  type="text"
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  className="w-full border border-slate-200 p-1.5 rounded-sm focus:outline-hidden font-semibold bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-bold mb-0.5 uppercase">Adresa Poslodavca:</label>
                <input
                  type="text"
                  value={employerAddress}
                  onChange={(e) => setEmployerAddress(e.target.value)}
                  className="w-full border border-slate-200 p-1.5 rounded-sm focus:outline-hidden font-semibold bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-bold mb-0.5 uppercase">Broj Naloga (Ručno):</label>
                <input
                  type="text"
                  placeholder={currentTrip ? currentTrip.request_number : '160-3/397'}
                  value={customDocNumber}
                  onChange={(e) => setCustomDocNumber(e.target.value)}
                  className="w-full border border-slate-200 p-1.5 rounded-sm focus:outline-hidden font-mono bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-bold mb-0.5 uppercase">Datum Naloga (Ručno):</label>
                <input
                  type="date"
                  value={customDocDate}
                  onChange={(e) => setCustomDocDate(e.target.value)}
                  className="w-full border border-slate-200 p-1.5 rounded-sm focus:outline-hidden font-mono bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Quick Search by Document number */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-2">
            <h3 className="font-semibold text-slate-700 text-xs flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-blue-600" />
              Pretraga po broju naloga
            </h3>
            <form onSubmit={handleSearchPrint} className="flex gap-1">
              <input
                type="text"
                placeholder="npr. PN-2026-05-00001"
                value={searchNumber}
                onChange={(e) => setSearchNumber(e.target.value)}
                className="flex-1 border border-slate-200 p-1.5 rounded-md text-xs focus:outline-hidden font-mono"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
              >
                Pronađi
              </button>
            </form>
            {searchError && (
              <div className="text-[10px] text-red-600 bg-red-50 p-1.5 rounded border border-red-100 flex items-start gap-1">
                <ShieldAlert className="w-3 h-3 shrink-0 mt-0.5" />
                <span>{searchError}</span>
              </div>
            )}
          </div>

          {/* List of Travel Orders to Select */}
          {printType === 'filled' && (
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-2">
              <h3 className="font-semibold text-slate-700 text-xs flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Odaberite nalog za prikaz
              </h3>
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {tripRequests.map(tr => {
                  const emp = employees.find(e => e.id === tr.employee_id);
                  const isSelected = selectedTripId === tr.id;
                  return (
                    <button
                      key={tr.id}
                      onClick={() => {
                        setSelectedTripId(tr.id);
                        setSearchError('');
                      }}
                      className={`w-full text-left p-2 rounded-md transition-colors text-xs border cursor-pointer ${
                        isSelected 
                          ? 'bg-blue-50 border-blue-200 text-blue-800 font-semibold' 
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="font-mono text-[10px] text-slate-500">{tr.request_number}</div>
                      <div className="truncate font-medium">{emp ? `${emp.first_name} ${emp.last_name}` : 'Nepoznato lice'}</div>
                      <div className="flex justify-between text-[9px] text-slate-400 mt-0.5">
                        <span>{tr.departure_date}</span>
                        <span className="uppercase">{tr.status}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Print help tips */}
          <div className="text-[11px] text-slate-500 bg-amber-50/50 p-3 rounded-lg border border-amber-200/50 leading-relaxed space-y-1.5">
            <h4 className="font-semibold text-amber-800">💡 Savet za štampanje:</h4>
            <p>U prozoru za štampu pretraživača (nakon što kliknete "Štampaj"):</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Uključite <b>"Background graphics"</b> (Grafika u pozadini) da bi se odštampale tanke linije i okviri.</li>
              <li>Isključite <b>"Headers and footers"</b> da biste uklonili URL i datum sa ivica stranice.</li>
              <li>Margine postavite na <b>"Default"</b> ili <b>"None"</b>.</li>
            </ul>
          </div>

        </div>

        {/* Right Side: Document Live Preview Pane */}
        <div className="flex-1 p-4 overflow-y-auto bg-slate-400 flex flex-col items-center" id="print-scroll-pane">
          
          <div className="flex flex-col gap-8 print:gap-0 print:space-y-0" id="print-layout-inner">
            
            {/* DOCUMENT PAGE 1: ZAHTEV ZA SLUŽBENO PUTOVANJE */}
            {(printTarget === 'zahtev' || printTarget === 'all') && (
              <div className="bg-white w-[210mm] min-h-[297mm] h-[297mm] p-[20mm] relative shadow-2xl border border-slate-500/20 print:shadow-none print:border-none print-page select-text text-black font-sans flex flex-col justify-between" id="page-zahtev">
              <div className="space-y-4">
                {/* Gornji tekst */}
                <div className="flex justify-between items-start text-[10px] leading-normal font-sans">
                  <div className="font-semibold text-gray-700">Образац бр. 4</div>
                  <div className="text-right text-gray-500 font-mono text-[9px] uppercase tracking-wider">
                    ZAHTEV ZA SL. PUTOVANJE
                  </div>
                </div>

                {/* Naslov */}
                <div className="text-center py-4 border-b-2 border-black font-sans">
                  <h1 className="text-base font-extrabold uppercase tracking-widest text-gray-950">
                    ЗАХТЕВ ЗА СЛУЖБЕНО ПУТОВАЊЕ
                  </h1>
                </div>

                {/* Odeljenje i Adresa */}
                <div className="grid grid-cols-2 gap-4 text-xs pt-2 font-sans">
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Одељење:</span>
                    <span className="border-b border-black flex-grow font-semibold pb-0.5 text-center">
                      {printType === 'filled' && currentTrip ? (currentTrip.department_name || 'Direkcija') : '__________________________________'}
                    </span>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Адреса:</span>
                    <span className="border-b border-black flex-grow font-semibold pb-0.5 text-center">
                      {printType === 'filled' && currentTrip ? (currentTrip.department_address || 'Ruska 4') : '__________________________________'}
                    </span>
                  </div>
                </div>

                {/* Relacija i Datum */}
                <div className="grid grid-cols-3 gap-4 text-xs pt-2 font-sans">
                  <div className="col-span-2 flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Релација службеног пута:</span>
                    <span className="border-b border-black flex-grow font-semibold pb-0.5 uppercase text-center">
                      {printType === 'filled' && currentTrip ? (currentTrip.route_relation || '__________________________________') : '__________________________________'}
                    </span>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Датум:</span>
                    <span className="border-b border-black flex-grow font-semibold font-mono pb-0.5 text-center">
                      {printType === 'filled' && currentTrip ? formatSerbianDate(currentTrip.departure_date) : '________________'}
                    </span>
                  </div>
                </div>

                {/* Prilog */}
                <div className="text-xs pt-2 flex items-end gap-2 font-sans">
                  <span className="font-bold text-gray-700 shrink-0">Прилог:</span>
                  <span className="border-b border-black flex-grow font-semibold pb-0.5 text-center">
                    /
                  </span>
                </div>

                {/* Tabela: Stručni radnici */}
                <div className="pt-2 font-sans">
                  <h3 className="text-[10px] font-bold text-gray-800 mb-1 uppercase tracking-wider">Стручни радници</h3>
                  <table className="w-full border-collapse border-2 border-black text-[11px]">
                    <thead>
                      <tr className="bg-gray-100 text-center font-bold text-[9px] uppercase border-b-2 border-black">
                        <th className="border border-black p-1.5 w-8">#</th>
                        <th className="border border-black p-1.5 w-1/3">Име и презиме</th>
                        <th className="border border-black p-1.5 w-1/4">Радно место</th>
                        <th className="border border-black p-1.5 w-1/4">Разлог путовања</th>
                        <th className="border border-black p-1.5">Сагласност непосредног руководиоца</th>
                      </tr>
                    </thead>
                    <tbody>
                      {printType === 'filled' ? (
                        <>
                          {parsedTravelers.map((t, idx) => {
                            const tEmp = employees.find(e => e.id === t.employee_id);
                            const supEmp = t.supervisor_id ? employees.find(e => e.id === t.supervisor_id) : null;
                            return (
                              <tr key={idx} className="h-8">
                                <td className="border border-black p-1 text-center font-bold">{idx + 1}</td>
                                <td className="border border-black p-1 text-left font-semibold uppercase pl-2">
                                  {tEmp ? `${tEmp.first_name} ${tEmp.last_name}` : ''}
                                </td>
                                <td className="border border-black p-1 text-left pl-2">{tEmp?.position || ''}</td>
                                <td className="border border-black p-1 text-left pl-2">{t.reason}</td>
                                <td className="border border-black p-1 text-center text-[10px] font-semibold">
                                  {supEmp ? `${supEmp.first_name} ${supEmp.last_name}` : 'ДА'}
                                </td>
                              </tr>
                            );
                          })}
                          {Array.from({ length: emptyTravelerRows }).map((_, i) => (
                            <tr key={`empty-${i}`} className="h-8">
                              <td className="border border-black p-1 text-center font-bold">{parsedTravelers.length + i + 1}</td>
                              <td className="border border-black p-1"></td>
                              <td className="border border-black p-1"></td>
                              <td className="border border-black p-1"></td>
                              <td className="border border-black p-1"></td>
                            </tr>
                          ))}
                        </>
                      ) : (
                        Array.from({ length: 4 }).map((_, i) => (
                          <tr key={i} className="h-8">
                            <td className="border border-black p-1 text-center font-bold">{i + 1}</td>
                            <td className="border border-black p-1"></td>
                            <td className="border border-black p-1"></td>
                            <td className="border border-black p-1"></td>
                            <td className="border border-black p-1"></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Vozač i Registarski broj vozila */}
                <div className="grid grid-cols-2 gap-4 text-xs pt-2 font-sans">
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Возач:</span>
                    <span className="border-b border-black flex-grow font-semibold pb-0.5 text-center">
                      {printType === 'filled' && currentTrip ? (
                        (() => {
                          const drv = employees.find(e => e.id === currentTrip.driver_employee_id);
                          return drv ? `${drv.first_name} ${drv.last_name}` : 'Sopstveno prevozno sredstvo';
                        })()
                      ) : '__________________________________'}
                    </span>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Регистарски број возила:</span>
                    <span className="border-b border-black flex-grow font-semibold font-mono pb-0.5 text-center">
                      {printType === 'filled' && currentTrip && currentVehicle ? currentVehicle.license_plate : '__________________________________'}
                    </span>
                  </div>
                </div>

                {/* Druga lica koja putuju */}
                <div className="pt-2 font-sans">
                  <h3 className="text-[10px] font-bold text-gray-800 mb-1 uppercase tracking-wider">Друга лица која путују</h3>
                  <table className="w-full border-collapse border-2 border-black text-[11px]">
                    <thead>
                      <tr className="bg-gray-100 text-center font-bold text-[9px] uppercase border-b-2 border-black">
                        <th className="border border-black p-1 w-8">#</th>
                        <th className="border border-black p-1 w-1/2">Име и презиме</th>
                        <th className="border border-black p-1">Разлог путовања</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="h-7">
                        <td className="border border-black p-1 text-center font-bold">1</td>
                        <td className="border border-black p-1">{printType === 'filled' && currentTrip?.other_travelers ? currentTrip.other_travelers : ''}</td>
                        <td className="border border-black p-1">{printType === 'filled' && currentTrip?.other_travelers ? 'Pratilac / drugo lice' : ''}</td>
                      </tr>
                      <tr className="h-7">
                        <td className="border border-black p-1 text-center font-bold">2</td>
                        <td className="border border-black p-1"></td>
                        <td className="border border-black p-1"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Prevoz dece */}
                <div className="pt-2 font-sans">
                  <h3 className="text-[10px] font-bold text-gray-800 mb-1 uppercase tracking-wider">Превоз деце</h3>
                  <table className="w-full border-collapse border-2 border-black text-[11px]">
                    <thead>
                      <tr className="bg-gray-100 text-center font-bold text-[9px] uppercase border-b-2 border-black">
                        <th className="border border-black p-1 w-8">#</th>
                        <th className="border border-black p-1 w-1/3">ДА/НЕ</th>
                        <th className="border border-black p-1">Година рођења детета</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="h-7">
                        <td className="border border-black p-1 text-center font-bold">1</td>
                        <td className="border border-black p-1 text-center">{printType === 'filled' && currentTrip?.child_transport_required ? 'DA' : 'NE'}</td>
                        <td className="border border-black p-1">{printType === 'filled' ? (currentTrip?.child_birth_year || '') : ''}</td>
                      </tr>
                      <tr className="h-7">
                        <td className="border border-black p-1 text-center font-bold">2</td>
                        <td className="border border-black p-1 text-center">NE</td>
                        <td className="border border-black p-1"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Planirana vremena dolaska i povratka */}
                <div className="grid grid-cols-2 gap-4 text-xs pt-2 font-sans">
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Планирано време доласка у место путовања:</span>
                    <span className="border-b border-black flex-grow text-center font-mono font-bold pb-0.5">
                      {printType === 'filled' && currentTrip
                        ? `${currentTrip.planned_arrival_date ? formatSerbianDate(currentTrip.planned_arrival_date) + ' u ' : ''}${currentTrip.planned_arrival_time || '10:00'}h`
                        : '__________________'}
                    </span>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="font-bold text-gray-700 shrink-0">Планирано време повратка:</span>
                    <span className="border-b border-black flex-grow text-center font-mono font-bold pb-0.5">
                      {printType === 'filled' && currentTrip
                        ? `${formatSerbianDate(currentTrip.return_date)} u ${currentTrip.return_time || '17:00'}h`
                        : '__________________'}
                    </span>
                  </div>
                </div>

                {/* Razlog kraćeg putovanja */}
                <div className="text-xs pt-2 space-y-1 font-sans">
                  <div className="font-bold text-gray-700">Уколико је захтев којим се тражи службено путовање краћи од три дана навести разлог:</div>
                  <div className="border-b border-black w-full h-6 text-gray-600 italic pl-2">
                    {printType === 'filled' && currentTrip?.short_trip_reason ? currentTrip.short_trip_reason : '/'}
                  </div>
                </div>
              </div>

              {/* Datumi i potpis podnosioca */}
              <div className="flex justify-between items-end w-full pt-8 text-xs font-sans">
                <div className="flex items-end gap-2 w-1/3">
                  <span className="font-bold text-gray-700 shrink-0">Датум:</span>
                  <span className="border-b border-black flex-grow text-center font-mono font-bold pb-0.5">
                    {printType === 'filled' && currentTrip ? formatSerbianDate(currentTrip.created_at.split('T')[0]) : '______________'}
                  </span>
                </div>
                <div className="w-1/3 text-center flex flex-col items-center">
                  <span className="font-bold text-gray-800 mb-1">Подносилац захтева,</span>
                  <div className="w-full border-b border-black text-center font-semibold text-[11px] pb-0.5">
                    {printType === 'filled' && currentEmployee ? `${currentEmployee.first_name} ${currentEmployee.last_name}` : '______________________'}
                  </div>
                </div>
              </div>
            </div>
            )}

            {(printTarget === 'nalog' || printTarget === 'all') && (
              <React.Fragment>
              <div className="bg-white w-[210mm] min-h-[297mm] h-[297mm] p-[20mm] relative shadow-2xl border border-slate-500/20 print:shadow-none print:border-none print-page select-text text-black font-serif flex flex-col justify-between" id="page-nalog">
              <div className="space-y-3.5">
                
                {/* Header Block */}
                <div className="flex justify-between items-start text-xs leading-normal">
                  <div className="space-y-0.5">
                    <div className="font-bold uppercase tracking-wide text-[11px] text-gray-950 font-sans">{employerName}</div>
                    <div className="uppercase text-[10px] text-gray-800 font-sans">{employerAddress}</div>
                    <div className="text-[10px] text-gray-800">Broj: <span className="font-mono font-bold border-b border-black px-1">{activeDocNumber}</span></div>
                    <div className="text-[10px] text-gray-800">Datum: <span className="font-mono font-bold border-b border-black px-1">{activeDocDate}</span></div>
                  </div>
                  <div className="text-right">
                    <div className="border border-black px-2 py-0.5 text-center font-mono font-bold text-[9px] uppercase tracking-wider">
                      OBRAZAC PN-1
                    </div>
                  </div>
                </div>

                {/* Main Centered Title */}
                <div className="text-center py-6">
                  <h1 className="text-base font-bold uppercase tracking-widest text-gray-950">
                    NALOG ZA SLUŽBENO PUTOVANJE
                  </h1>
                </div>

                {/* Body Form Fields */}
                <div className="space-y-4 text-[12px] leading-relaxed">
                  
                  {/* Field: Employee Name */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Radnik-ca*</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 text-[13px] tracking-wide uppercase min-h-[24px]">
                      {printType === 'filled' && currentEmployee ? `${currentEmployee.first_name} ${currentEmployee.last_name}` : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Position */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Raspoređen-na* na radno mesto</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentEmployee ? currentEmployee.position : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Department */}
                  <div className="flex items-end w-full">
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px] italic text-[11px]">
                      {printType === 'filled' && currentEmployee ? `Odeljenja ${currentEmployee.department}` : '____________________________________________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Dates of Travel */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">upućuje se na službeni put dana</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 font-mono min-h-[24px]">
                      {printType === 'filled' && currentTrip ? `${formatSerbianDate(currentTrip.departure_date)} - ${formatSerbianDate(currentTrip.return_date)} godine` : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Destination City */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">na relaciji*</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 uppercase tracking-wide min-h-[24px] text-[11px]">
                      {printType === 'filled' && currentTrip ? (currentTrip.route_relation || (currentDestination ? `${currentDestination.name} (${currentDestination.country})` : '')) : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Driver */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Izabrani vozač*</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? (
                        (() => {
                          const drv = employees.find(e => e.id === currentTrip.driver_employee_id);
                          return drv ? `${drv.first_name} ${drv.last_name}` : '____________________';
                        })()
                      ) : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Transport Type & Vehicle Plate */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Koristiti službeno vozilo* registarskog broja:</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? (currentVehicle ? `${currentVehicle.brand} ${currentVehicle.model} – ${currentVehicle.license_plate}` : '____________________') : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Field: Planned Arrival & Return Times */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Planirano vreme dolaska:</span>
                    <div className="flex-grow border-b border-black text-center font-bold font-mono pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? `${currentTrip.planned_arrival_time || '08:00'}č` : '______'}
                    </div>
                    <span className="shrink-0 px-2">vreme povratka:</span>
                    <div className="flex-grow border-b border-black text-center font-bold font-mono pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? `${currentTrip.return_time || '16:00'}č` : '______'}
                    </div>
                  </div>

                  {/* Field: Other travelers & Child transport */}
                  <div className="flex items-end w-full font-serif">
                    <span className="shrink-0 pr-2">Druga lica koja putuju:</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? (currentTrip.other_travelers || 'Nema') : '____________________'}
                    </div>
                    <span className="shrink-0 px-2">Prevoz dece (DA/NE):</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? (currentTrip.child_transport_required ? 'DA' : 'NE') : '____'}
                    </div>
                  </div>

                  {/* Field: Short Trip Reason & Supervisor Approval */}
                  <div className="flex items-end w-full font-serif">
                    <span className="shrink-0 pr-2">Saglasnost rukovodioca:</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? 'DA' : '__________'}
                    </div>
                    <span className="shrink-0 px-2">Prilog:</span>
                    <div className="flex-grow border-b border-black text-center font-bold pb-0.5 min-h-[24px] truncate">
                      {printType === 'filled' && currentTrip ? (currentTrip.attachment_note || '/') : '____________________'}
                    </div>
                  </div>

                  {/* Field: Allowance Amount */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Dnevnica za ovo službeno putovanje pripada u iznosu od din.</span>
                    <div className="flex-grow border-b border-black text-center font-bold font-mono pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentCalculation ? `${currentCalculation.daily_allowance_rate.toLocaleString()} RSD` : '______________________'}
                    </div>
                  </div>

                  {/* Field: Keep up to date */}
                  <div className="flex items-end w-full">
                    <span className="shrink-0 pr-2">Na službenom putu će se zadržati najdalje do</span>
                    <div className="flex-grow border-b border-black text-center font-bold font-mono pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? `${formatSerbianDate(currentTrip.return_date)} godine` : '____________________________________________________'}
                    </div>
                  </div>

                  {/* Standard Serbian Legal text clause */}
                  <div className="text-[10px] text-justify text-gray-800 leading-relaxed pt-2">
                    a u roku od 48 časova po povratku sa službenog puta i dolasku na posao, podneće pismeni izveštaj o obavljenom poslu. Račun o učinjenim putnim troškovima podneti u roku od tri dana.
                  </div>

                  {/* Field: Cost center / Funding code */}
                  <div className="flex items-end w-full pt-1">
                    <span className="shrink-0 pr-2">Putni troškovi padaju na teret:</span>
                    <div className="flex-grow border-b border-black text-center font-bold font-mono pb-0.5 min-h-[24px]">
                      {printType === 'filled' && currentTrip ? (currentTrip.funding_code || '0100') : '____________________________________________________'}
                    </div>
                  </div>

                </div>
              </div>

              {/* Page 1 Bottom Signatures */}
              <div className="flex justify-between items-end w-full pt-8">
                <div className="w-1/3 text-center">
                  <span className="text-[11px] font-bold italic text-gray-600">(M.P.)</span>
                </div>
                <div className="w-1/3 text-center flex flex-col items-center">
                  <span className="text-[11px] font-bold text-gray-800 mb-1">Nalogodavac,</span>
                  <div className="w-48 border-b border-black h-8"></div>
                </div>
              </div>
            </div>

            {/* DOCUMENT PAGE 2: IZVEŠTAJ SA SLUŽBENOG PUTA */}
            <div className="bg-white w-[210mm] min-h-[297mm] h-[297mm] p-[20mm] relative shadow-2xl border border-slate-500/20 print:shadow-none print:border-none print-page select-text text-black font-serif flex flex-col justify-between" id="page-izvestaj">
              <div className="space-y-6">
                
                {/* Header Title */}
                <div className="text-center py-6 border-b border-black pb-3">
                  <h1 className="text-base font-bold uppercase tracking-widest text-gray-900">
                    IZVEŠTAJ SA SLUŽBENOG PUTOVANJA
                  </h1>
                </div>

                {/* Notebook line area for report text */}
                <div className="relative w-full min-h-[520px] notebook-lines text-[11px] leading-[28px] text-justify font-sans px-3 py-1">
                  {printType === 'filled' && currentCalculation?.report_text ? (
                    <div className="whitespace-pre-wrap leading-[28px] text-gray-850 font-semibold font-sans">
                      {currentCalculation.report_text}
                    </div>
                  ) : (
                    // Render empty lines (handled by CSS repeating-linear-gradient)
                    <div className="h-full w-full"></div>
                  )}
                </div>

              </div>

              {/* Page 2 Bottom Notes */}
              <div className="space-y-6">
                <div className="text-[9px] font-bold text-gray-800 uppercase tracking-wide leading-relaxed">
                  Napomena: PRAVDATI U ROKU OD 3 DANA OD ZAVRŠETKA SL. PUTA
                </div>

                <div className="flex justify-between items-end w-full pt-2">
                  <div className="w-1/2 flex items-end">
                    <span className="shrink-0 pr-1 text-xs font-semibold text-gray-700">Predao dana:</span>
                    <div className="flex-grow border-b border-black text-center font-mono font-bold pb-0.5 text-xs min-h-[20px]">
                      {printType === 'filled' && currentCalculation?.finalized_at ? formatSerbianDate(currentCalculation.finalized_at.split('T')[0]) : '______________________'}
                    </div>
                  </div>
                  <div className="w-1/3 text-center flex flex-col items-center">
                    <div className="w-40 border-b border-black h-8"></div>
                    <span className="text-[9px] uppercase tracking-wider text-gray-500 mt-1 font-semibold">(potpis podnosioca izveštaja)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* DOCUMENT PAGE 3: PUTNI RAČUN */}
            <div className="bg-white w-[210mm] min-h-[297mm] h-[297mm] p-[15mm] relative shadow-2xl border border-slate-500/20 print:shadow-none print:border-none print-page-no-break select-text text-black font-serif flex flex-col justify-between" id="page-racun">
              <div className="space-y-3">
                
                {/* Header text */}
                <div className="text-center space-y-0.5">
                  <div className="text-[10px] text-gray-700 font-sans italic">
                    Na osnovu prednjeg naloga izvršio sam službeno putovanje i podnosim sledeći
                  </div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-950 font-sans">
                    PUTNI RAČUN
                  </h2>
                </div>

                {/* THE GREAT TABLE GRID */}
                <table className="w-full border-collapse border-2 border-black text-[10px] font-sans">
                  <tbody>
                    
                    {/* A) DNEVNICE */}
                    <tr>
                      <td rowSpan={2} className="border-2 border-black w-8 text-center font-bold bg-gray-100 uppercase text-[8px] vertical-text p-1 leading-none">
                        Dnevnice
                      </td>
                      <td colSpan={3} className="border border-black p-1 text-left text-gray-800">
                        Dan odlaska: <span className="font-bold border-b border-dashed border-black font-mono px-1">
                          {printType === 'filled' && currentCalculation ? formatSerbianDateTime(currentCalculation.departure_datetime).date : '__________'}
                        </span> u <span className="font-bold border-b border-dashed border-black font-mono px-1">
                          {printType === 'filled' && currentCalculation ? formatSerbianDateTime(currentCalculation.departure_datetime).time : '____'}
                        </span> čas.
                      </td>
                      <td className="border border-black p-1 text-center font-bold w-12 text-[8px] uppercase">Broj čas.</td>
                      <td className="border border-black p-1 text-center font-bold w-12 text-[8px] uppercase">Broj dnev.</td>
                      <td className="border border-black p-1 text-center font-bold w-20 text-[8px] uppercase">Po dinara</td>
                      <td className="border border-black p-1 text-right font-bold w-24 bg-gray-150 uppercase text-[8px] text-center">SVEGA DINARA</td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="border border-black p-1 text-left text-gray-800">
                        Dan povratka: <span className="font-bold border-b border-dashed border-black font-mono px-1">
                          {printType === 'filled' && currentCalculation ? formatSerbianDateTime(currentCalculation.return_datetime).date : '__________'}
                        </span> u <span className="font-bold border-b border-dashed border-black font-mono px-1">
                          {printType === 'filled' && currentCalculation ? formatSerbianDateTime(currentCalculation.return_datetime).time : '____'}
                        </span> čas.
                      </td>
                      <td className="border border-black p-1 text-center font-mono font-bold">
                        {printType === 'filled' && currentCalculation ? currentCalculation.total_hours : ''}
                      </td>
                      <td className="border border-black p-1 text-center font-mono font-bold">
                        {printType === 'filled' && currentCalculation ? currentCalculation.total_days : ''}
                      </td>
                      <td className="border border-black p-1 text-center font-mono font-bold">
                        {printType === 'filled' && currentCalculation ? currentCalculation.daily_allowance_rate.toLocaleString() : ''}
                      </td>
                      <td className="border border-black p-1 text-right font-mono font-extrabold text-gray-900 bg-gray-50/60">
                        {printType === 'filled' && currentCalculation ? currentCalculation.total_allowance.toLocaleString('sr-RS', { minimumFractionDigits: 2 }) : ''}
                      </td>
                    </tr>

                    {/* B) PREVOZNI TROŠKOVI HEADERS */}
                    <tr className="bg-gray-100 text-center font-bold text-[8px] uppercase border-t-2 border-black">
                      <td rowSpan={6} className="border-2 border-black w-8 text-center font-bold vertical-text uppercase p-1 leading-none">
                        Prevozni troškovi
                      </td>
                      <td className="border border-black p-1 w-1/4">od</td>
                      <td className="border border-black p-1 w-1/4">do</td>
                      <td className="border border-black p-1">vrsta prevoza</td>
                      <td className="border border-black p-1 w-10">kl.</td>
                      <td colSpan={2} className="border border-black p-1 w-24">dinara</td>
                    </tr>

                    {/* RENDERING EXACTLY 5 PREVOZNI TROŠKOVI ROWS */}
                    {Array.from({ length: 5 }).map((_, i) => {
                      const route = currentRoutes[i];
                      if (printType === 'filled' && route) {
                        const dCity = cities.find(c => c.id === route.departure_city_id)?.name || '';
                        const aCity = cities.find(c => c.id === route.arrival_city_id)?.name || '';
                        const isSopstveno = route.transport_type === 'Sopstveno vozilo';
                        const transportCost = isSopstveno ? route.distance_km * 40 : 0;
                        return (
                          <tr key={`prevoz-${i}`} className="h-6 font-mono text-[10px]">
                            <td className="border border-black p-1 font-sans font-medium text-gray-800">{dCity}</td>
                            <td className="border border-black p-1 font-sans font-medium text-gray-800">{aCity}</td>
                            <td className="border border-black p-1 text-center font-sans text-[9px] font-medium text-gray-700">{route.transport_type}</td>
                            <td className="border border-black p-1 text-center">1</td>
                            <td colSpan={2} className="border border-black p-1 text-right font-bold text-gray-950 bg-gray-50/20">
                              {transportCost > 0 ? transportCost.toLocaleString('sr-RS', { minimumFractionDigits: 2 }) : '/'}
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr key={`prevoz-empty-${i}`} className="h-6">
                          <td className="border border-black p-1"></td>
                          <td className="border border-black p-1"></td>
                          <td className="border border-black p-1"></td>
                          <td className="border border-black p-1 text-center"></td>
                          <td colSpan={2} className="border border-black p-1"></td>
                        </tr>
                      );
                    })}

                    {/* C) OSTALO EXPENSES HEADERS */}
                    <tr className="bg-gray-100 text-center font-bold text-[8px] uppercase border-t-2 border-black">
                      <td rowSpan={4} className="border-2 border-black w-8 text-center font-bold vertical-text uppercase p-1 leading-none">
                        Ostalo
                      </td>
                      <td colSpan={4} className="border border-black p-1 text-left pl-2">Opis priloženih računa (putarine, parking, smeštaj)</td>
                      <td colSpan={2} className="border border-black p-1 w-24">dinara</td>
                    </tr>

                    {/* RENDERING EXACTLY 3 OSTALO ROWS */}
                    {Array.from({ length: 3 }).map((_, i) => {
                      const expense = currentExpenses[i];
                      if (printType === 'filled' && expense) {
                        return (
                          <tr key={`ostalo-${i}`} className="h-6 font-mono text-[10px]">
                            <td colSpan={4} className="border border-black p-1 text-left pl-2 font-sans italic text-gray-800 font-medium">
                              {expense.description} {expense.receipt_path ? '(Račun priložen)' : ''}
                            </td>
                            <td colSpan={2} className="border border-black p-1 text-right font-bold text-gray-950 bg-gray-50/20">
                              {expense.amount.toLocaleString('sr-RS', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr key={`ostalo-empty-${i}`} className="h-6">
                          <td colSpan={4} className="border border-black p-1"></td>
                          <td colSpan={2} className="border border-black p-1"></td>
                        </tr>
                      );
                    })}

                    {/* D) SVEGA / TOTAL SUMS */}
                    <tr className="border-t-2 border-black font-bold">
                      <td colSpan={5} className="border border-black p-1.5 text-right uppercase bg-gray-50 text-[8px] tracking-wider text-gray-700">Svega (Putni račun ukupno)</td>
                      <td colSpan={2} className="border-2 border-black p-1.5 text-right font-mono font-extrabold text-blue-900 bg-gray-100">
                        {printType === 'filled' && currentCalculation ? currentCalculation.grand_total.toLocaleString('sr-RS', { minimumFractionDigits: 2 }) : ''}
                      </td>
                    </tr>
                    <tr className="font-bold">
                      <td colSpan={5} className="border border-black p-1.5 text-right uppercase text-[8px] tracking-wider text-gray-700">Primljena akontacija (-)</td>
                      <td colSpan={2} className="border-2 border-black p-1.5 text-right font-mono font-extrabold text-gray-800 bg-gray-50/40">
                        {printType === 'filled' && currentTrip ? currentTrip.advance_amount.toLocaleString('sr-RS', { minimumFractionDigits: 2 }) : '0,00'}
                      </td>
                    </tr>
                    <tr className={`font-bold border-b-2 border-black ${printType === 'filled' && currentCalculation && currentCalculation.final_amount >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                      <td colSpan={5} className="border border-black p-1.5 text-right uppercase text-[8px] tracking-wider">
                        {printType === 'filled' && currentCalculation && currentCalculation.final_amount >= 0 ? 'Ostaje za isplatu (Zaposlenom)' : 'Ostaje za povraćaj (U blagajnu)'}
                      </td>
                      <td colSpan={2} className="border-2 border-black p-1.5 text-right font-mono font-extrabold text-[11px] bg-white">
                        {printType === 'filled' && currentCalculation ? Math.abs(currentCalculation.final_amount).toLocaleString('sr-RS', { minimumFractionDigits: 2 }) : ''}
                      </td>
                    </tr>

                  </tbody>
                </table>

                {/* Signature, location and date details under table */}
                <div className="flex justify-between items-end text-xs pt-2">
                  <div className="w-1/2 space-y-1.5 text-gray-800">
                    <div>Broj priloga: <span className="border-b border-black font-mono font-bold px-4">{printType === 'filled' && currentCalculation ? currentCalculation.attachments_count : '_____'}</span></div>
                    <div className="flex items-end">
                      <span className="shrink-0">U</span>
                      <div className="border-b border-black flex-grow mx-1 text-center font-bold">Beogradu</div>
                      <span className="shrink-0">, dana</span>
                      <div className="border-b border-black w-28 text-center font-mono font-bold">{printType === 'filled' && currentCalculation?.finalized_at ? formatSerbianDate(currentCalculation.finalized_at.split('T')[0]) : '__________'}</div>
                    </div>
                  </div>
                  <div className="w-1/3 text-center flex flex-col items-center">
                    <div className="w-40 border-b border-black h-6"></div>
                    <span className="text-[8px] uppercase tracking-wider text-gray-500 mt-1 font-semibold">(podnosilac računa)</span>
                  </div>
                </div>

                {/* POTVRDA I LIKVIDACIJA (EXACT legal Serbian accounting text) */}
                <div className="border-t border-black pt-2 space-y-1 text-[9px] text-justify leading-[14px] text-gray-900">
                  <p>
                    Potvrđujem da je putovanje izvršeno prema ovom nalogu i odobravam isplatu putnog računa od dinara <span className="font-bold border-b border-black font-mono px-4">{printType === 'filled' && currentCalculation ? currentCalculation.grand_total.toLocaleString() : '..........................'}</span> slovima <span className="border-b border-black italic px-4">{printType === 'filled' && currentCalculation ? 'prema priloženom specifikacijskom računu' : '...........................................................................................................'}</span>
                  </p>
                  <p>
                    na teret <span className="font-bold border-b border-black font-mono px-4">{printType === 'filled' && currentTrip ? (currentTrip.funding_code || '0100') : '.........................................'}</span>.
                  </p>
                  <p>
                    U <span className="border-b border-black px-4 font-semibold">Beogradu</span> dana <span className="border-b border-black font-mono px-4">{printType === 'filled' && currentCalculation?.finalized_at ? formatSerbianDate(currentCalculation.finalized_at.split('T')[0]) : '.....................'}</span>
                  </p>
                </div>

                {/* Likvidator, nalogodavac, rukovodilac */}
                <div className="grid grid-cols-2 gap-8 pt-2 text-center text-[9px] text-gray-900">
                  <div className="space-y-1.5 flex flex-col items-center">
                    <span className="font-semibold">Likvidirao,</span>
                    <div className="w-44 border-b border-black h-4"></div>
                    <span className="text-[8px] text-gray-400 uppercase tracking-wider font-semibold">(potpis likvidatora)</span>
                  </div>
                  <div className="space-y-1.5 flex flex-col items-center">
                    <span className="font-semibold">Nalogodavac,</span>
                    <div className="w-44 border-b border-black h-4"></div>
                    <span className="text-[8px] text-gray-400 uppercase tracking-wider font-semibold">(potpis ovlašćenog lica)</span>
                  </div>
                </div>

                <div className="flex justify-center pt-1 text-center text-[9px] text-gray-950">
                  <div className="space-y-1.5 flex flex-col items-center">
                    <span className="font-semibold">rukovodilac računovodstva,</span>
                    <div className="w-56 border-b border-black h-4"></div>
                    <span className="text-[8px] text-gray-400 uppercase tracking-wider font-semibold">(potpis rukovodioca)</span>
                  </div>
                </div>

                {/* BLAGAJNIČKI NALOG BLOCK (CASHIER SETTLEMENT) */}
                <div className="border border-black p-2 bg-gray-50 rounded-sm space-y-1.5 text-[9px] text-gray-900">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div>Isplatio din. <span className="border-b border-dashed border-black px-6 font-mono font-bold">{printType === 'filled' && currentCalculation && currentCalculation.final_amount >= 0 ? Math.abs(currentCalculation.final_amount).toLocaleString() : '...................'}</span></div>
                      <div>Naplatio din. <span className="border-b border-dashed border-black px-6 font-mono font-bold">{printType === 'filled' && currentCalculation && currentCalculation.final_amount < 0 ? Math.abs(currentCalculation.final_amount).toLocaleString() : '...................'}</span></div>
                      <div className="pt-2 font-bold uppercase tracking-wider text-gray-700">Blagajnik,</div>
                      <div className="w-32 border-b border-black h-4"></div>
                    </div>
                    <div className="space-y-1">
                      <div>Primio din. <span className="border-b border-dashed border-black px-6 font-mono font-bold">{printType === 'filled' && currentCalculation && currentCalculation.final_amount >= 0 ? Math.abs(currentCalculation.final_amount).toLocaleString() : '...................'}</span></div>
                      <div>Vratio din. <span className="border-b border-dashed border-black px-6 font-mono font-bold">{printType === 'filled' && currentCalculation && currentCalculation.final_amount < 0 ? Math.abs(currentCalculation.final_amount).toLocaleString() : '...................'}</span></div>
                      <div className="pt-2 font-bold uppercase tracking-wider text-gray-700">Primio / Vratio,</div>
                      <div className="w-32 border-b border-black h-4"></div>
                      <div className="text-[7px] text-gray-400 uppercase text-center font-semibold">(podnosilac računa)</div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
            </React.Fragment>
          )}

          </div>

        </div>

      </div>

    </div>
  );
}
