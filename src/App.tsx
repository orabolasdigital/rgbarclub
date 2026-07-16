/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Layout } from './components/layout/Layout';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './lib/firebase';

// Pages
import { Home } from './pages/Home';
import { Gallery } from './pages/Gallery';
import { Agenda } from './pages/Agenda';
import { Voucher } from './pages/Voucher';
import { Menu } from './pages/Menu';
import { Toys } from './pages/Toys';
import { Members } from './pages/Members';
import { LocationPage } from './pages/Location';
import { Rules } from './pages/Rules';
import { Privacy } from './pages/Privacy';
import { Policies } from './pages/Policies';
import { Sobre } from './pages/Sobre';
import { Guias } from './pages/Guias';
import { Loja } from './pages/Loja';
import { Combos } from './pages/Combos';
import MassagePage from './pages/MassagePage';
import BarberPage from './pages/BarberPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ClientDashboard } from './pages/ClientDashboard';
import { EventDetails } from './pages/EventDetails';
import { Checkout } from './pages/Checkout';
import { Aprovado } from './pages/Aprovado';
import { Pendente } from './pages/Pendente';
import { Falhou } from './pages/Falhou';
import { PDV } from './pages/pdv/PDV';
import { PDVEspelhoPage } from './pages/pdv/PDVEspelhoPage';
import { GuideDetails } from './pages/GuideDetails';

import { TrackingInjector } from './components/TrackingInjector';
import { AgeGate } from './components/AgeGate';

function ProtectedRoute({ pageKey, children }: { pageKey: string; children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    async function checkVisibility() {
      try {
        const visSnap = await getDoc(doc(db, 'system_settings', 'page_visibility'));
        if (visSnap.exists()) {
          const data = visSnap.data();
          if (data[pageKey] === false) {
            setAllowed(false);
          }
        }
      } catch (e) {
        console.error("Erro ao verificar visibilidade:", e);
      } finally {
        setLoading(false);
      }
    }
    checkVisibility();
  }, [pageKey]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-[#ff4d00] animate-pulse font-oswald text-xl uppercase tracking-widest">Carregando...</div>
      </div>
    );
  }

  if (!allowed) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function SubdomainHandler() {
  const location = useLocation();

  useEffect(() => {
    const isBarflowSubdomain = typeof window !== 'undefined' && (
      window.location.hostname === 'barflow.rgbarclub.com' || 
      window.location.search.includes('subdomain=barflow') ||
      (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'barflow')
    );

    const isMainDomain = typeof window !== 'undefined' && (
      window.location.hostname === 'rgbarclub.com' || 
      window.location.hostname === 'www.rgbarclub.com'
    );

    if (isMainDomain) {
      if (location.pathname === '/painel') {
        window.location.href = `https://barflow.rgbarclub.com/${location.search}`;
      } else if (location.pathname.startsWith('/pdv')) {
        window.location.href = `https://barflow.rgbarclub.com${location.pathname}${location.search}`;
      }
    }

    if (isBarflowSubdomain) {
      const allowedPaths = ['/', '/pdv', '/pdv/espelho', '/painel'];
      if (!allowedPaths.includes(location.pathname)) {
        window.location.href = `https://rgbarclub.com${location.pathname}${location.search}`;
      }
    }
  }, [location]);

  return null;
}

export default function App() {
  const isBarflowSubdomain = typeof window !== 'undefined' && (
    window.location.hostname === 'barflow.rgbarclub.com' || 
    window.location.search.includes('subdomain=barflow') ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'barflow')
  );

  return (
    <HelmetProvider>
      <TrackingInjector />
      <BrowserRouter>
        <ScrollToTop />
        <SubdomainHandler />
        <AgeGate />
        <Layout>
          {isBarflowSubdomain ? (
            <Routes>
              <Route path="/" element={<AdminDashboard />} />
              <Route path="/painel" element={<Navigate to="/" replace />} />
              <Route path="/pdv" element={<PDV />} />
              <Route path="/pdv/espelho" element={<PDVEspelhoPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          ) : (
            <Routes>
            <Route path="/" element={<Home />} />
          <Route path="/inicio" element={<Navigate to="/" replace />} />
          
          <Route path="/galeria" element={
            <ProtectedRoute pageKey="Galeria">
              <Gallery />
            </ProtectedRoute>
          } />
          
          <Route path="/agenda" element={
            <ProtectedRoute pageKey="Agenda">
              <Agenda />
            </ProtectedRoute>
          } />
          
          <Route path="/clientes" element={
            <ProtectedRoute pageKey="Membro">
              <ClientDashboard />
            </ProtectedRoute>
          } />
          <Route path="/clientes/:clientName" element={
            <ProtectedRoute pageKey="Membro">
              <ClientDashboard />
            </ProtectedRoute>
          } />
          <Route path="/cliente" element={<Navigate to="/clientes" replace />} />
          <Route path="/cliente/:clientName" element={
            <ProtectedRoute pageKey="Membro">
              <ClientDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/aprovado" element={<Aprovado />} />
          <Route path="/pendente" element={<Pendente />} />
          <Route path="/falhou" element={<Falhou />} />
          
          <Route path="/agenda/evento/:slug/:id" element={
            <ProtectedRoute pageKey="Agenda">
              <EventDetails />
            </ProtectedRoute>
          } />
          <Route path="/agenda/evento/:slug" element={
            <ProtectedRoute pageKey="Agenda">
              <EventDetails />
            </ProtectedRoute>
          } />
          <Route path="/evento/:slug" element={
            <ProtectedRoute pageKey="Agenda">
              <EventDetails />
            </ProtectedRoute>
          } />
          <Route path="/evento/:id" element={
            <ProtectedRoute pageKey="Agenda">
              <EventDetails />
            </ProtectedRoute>
          } />
          
          <Route path="/locacao" element={
            <ProtectedRoute pageKey="Locacao">
              <LocationPage />
            </ProtectedRoute>
          } />
          <Route path="/massagem" element={
            <ProtectedRoute pageKey="Massagem">
              <MassagePage />
            </ProtectedRoute>
          } />
          <Route path="/barbearia" element={
            <ProtectedRoute pageKey="Barbearia">
              <BarberPage />
            </ProtectedRoute>
          } />
          <Route path="/reservas" element={<Navigate to="/locacao" replace />} />
          
          <Route path="/guias" element={
            <ProtectedRoute pageKey="Guias">
              <Guias />
            </ProtectedRoute>
          } />
          <Route path="/guias/:slug" element={
            <ProtectedRoute pageKey="Guias">
              <GuideDetails />
            </ProtectedRoute>
          } />
          
          <Route path="/regras" element={
            <ProtectedRoute pageKey="Regras">
              <Rules />
            </ProtectedRoute>
          } />
          
          <Route path="/cardapio" element={
            <ProtectedRoute pageKey="Cardapio">
              <Menu />
            </ProtectedRoute>
          } />
          <Route path="/menu" element={<Navigate to="/cardapio" replace />} />
          
          <Route path="/combos" element={
            <ProtectedRoute pageKey="Combo">
              <Combos />
            </ProtectedRoute>
          } />
          
          <Route path="/loja" element={
            <ProtectedRoute pageKey="Loja">
              <Loja />
            </ProtectedRoute>
          } />
          
          <Route path="/voucher" element={
            <ProtectedRoute pageKey="Voucher">
              <Voucher />
            </ProtectedRoute>
          } />
          <Route path="/novo" element={<Navigate to="/voucher" replace />} />
          
          <Route path="/toys" element={
            <ProtectedRoute pageKey="Toy">
              <Toys />
            </ProtectedRoute>
          } />
          <Route path="/acessorios" element={<Navigate to="/toys" replace />} />
          
          <Route path="/membros" element={
            <ProtectedRoute pageKey="Membro">
              <Members />
            </ProtectedRoute>
          } />
          
          <Route path="/privacidade" element={
            <ProtectedRoute pageKey="Privacidade">
              <Privacy />
            </ProtectedRoute>
          } />
          
          <Route path="/politicas" element={
            <ProtectedRoute pageKey="Politicas">
              <Policies />
            </ProtectedRoute>
          } />
          <Route path="/compras" element={<Navigate to="/politicas" replace />} />
          
          <Route path="/sobre" element={
            <ProtectedRoute pageKey="Sobre">
              <Sobre />
            </ProtectedRoute>
          } />
          
          <Route path="/painel" element={<AdminDashboard />} />
          <Route path="/pdv" element={<PDV />} />
          <Route path="/pdv/espelho" element={<PDVEspelhoPage />} />
          
          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
          )}
      </Layout>
    </BrowserRouter>
    </HelmetProvider>
  );
}
