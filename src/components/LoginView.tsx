/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { ShieldCheck, Mail, Lock, AlertCircle, Key, ArrowRight } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Molimo popunite sva polja.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Došlo je do greške prilikom prijave.');
      }

      onLoginSuccess(data as User);
    } catch (err: any) {
      setError(err.message || 'Greška pri povezivanju sa serverom.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-gray-50 text-xs text-gray-800 font-sans p-4 relative overflow-hidden select-none" id="login-screen">
      {/* Background accents */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 blur-3xl"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/5 blur-3xl"></div>

      <div className="w-full max-w-md bg-white border border-gray-200 shadow-xl rounded-lg overflow-hidden flex flex-col relative z-10 transition-all">
        
        {/* Card Header */}
        <div className="bg-slate-900 text-white px-8 py-6 text-center border-b border-slate-800 relative">
          <div className="absolute top-3 left-4 flex gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/90 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/90 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/90 inline-block"></span>
          </div>

          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center font-extrabold text-white text-xl mx-auto shadow-md mb-2">PN</div>
          <h1 className="text-lg font-bold tracking-tight uppercase">PUTNI NALOZI</h1>
          <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider font-semibold">Sistem za evidenciju i obračun službenih putovanja</p>
        </div>

        {/* Card Body */}
        <div className="px-8 py-6 flex flex-col gap-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-sm flex items-start gap-2 animate-pulse">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-semibold">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-gray-600 uppercase tracking-wider text-[10px]">Email Adresa</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="npr. dusanka.skoric@gcsrbg.org"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-sm focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 text-xs transition-all font-semibold"
                />
              </div>
            </div>

            {/* Password / JMBG Field */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="font-bold text-gray-600 uppercase tracking-wider text-[10px]">Lozinka / Matični Broj (JMBG)</label>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Unesite vašu lozinku ili JMBG"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-sm focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 text-xs transition-all font-semibold"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2.5 mt-2 rounded-sm bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              {loading ? (
                <>
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent inline-block"></span>
                  <span>Provera podataka...</span>
                </>
              ) : (
                <>
                  <span>Prijavi se na sistem</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Logins Section */}
          <div className="mt-2 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-1.5 text-gray-500 font-bold mb-3 uppercase tracking-wider text-[10px]">
              <Key className="w-3.5 h-3.5" />
              <span>Brzi pristup za testiranje (Baza podataka):</span>
            </div>
            
            <div className="flex flex-col gap-2">
              <button
                onClick={() => fillDemo('admin.admin@gcsrbg.org', 'admin')}
                className="w-full p-2.5 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-200 rounded-sm text-left flex items-center justify-between group transition-all"
              >
                <div>
                  <div className="font-bold text-gray-700 group-hover:text-blue-700 text-xs">Admin Administrator</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">Uloga: <span className="text-red-600 font-semibold uppercase">Administrator</span></div>
                </div>
                <div className="text-right text-[10px] text-gray-500 font-mono font-bold bg-white border border-gray-200 px-1.5 py-0.5 rounded-sm">
                  admin
                </div>
              </button>

              <button
                onClick={() => fillDemo('dusanka.skoric@gcsrbg.org', '10019857100001')}
                className="w-full p-2.5 bg-gray-50 hover:bg-emerald-50 border border-gray-200 hover:border-emerald-200 rounded-sm text-left flex items-center justify-between group transition-all"
              >
                <div>
                  <div className="font-bold text-gray-700 group-hover:text-emerald-700 text-xs">Dušanka Škorić</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">Uloga: <span className="text-emerald-600 font-semibold uppercase">Zaposleni (Odeljenje Barajevo)</span></div>
                </div>
                <div className="text-right text-[10px] text-gray-500 font-mono font-bold bg-white border border-gray-200 px-1.5 py-0.5 rounded-sm">
                  JMBG lozinka
                </div>
              </button>
            </div>
          </div>

        </div>

        {/* Card Footer */}
        <div className="bg-gray-50 border-t border-gray-100 px-8 py-3 text-center text-[10px] text-gray-400 font-mono flex justify-between">
          <span>BAZA: SQLITE (database.sqlite)</span>
          <span>SIGURAN PRISTUP ●</span>
        </div>
      </div>
    </div>
  );
}
