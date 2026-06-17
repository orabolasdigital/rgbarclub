/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Layout } from './components/layout/Layout';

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

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <HelmetProvider>
      <TrackingInjector />
      <BrowserRouter>
        <ScrollToTop />
        <AgeGate />
        <Layout>
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/inicio" element={<Navigate to="/" replace />} />
          <Route path="/galeria" element={<Gallery />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/clientes" element={<ClientDashboard />} />
          <Route path="/clientes/:clientName" element={<ClientDashboard />} />
          <Route path="/cliente" element={<Navigate to="/clientes" replace />} />
          <Route path="/cliente/:clientName" element={<ClientDashboard />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/aprovado" element={<Aprovado />} />
          <Route path="/pendente" element={<Pendente />} />
          <Route path="/falhou" element={<Falhou />} />
          <Route path="/agenda/evento/:slug/:id" element={<EventDetails />} />
          <Route path="/agenda/evento/:slug" element={<EventDetails />} />
          <Route path="/evento/:slug" element={<EventDetails />} />
          <Route path="/evento/:id" element={<EventDetails />} />
          <Route path="/locacao" element={<LocationPage />} />
          <Route path="/massagem" element={<MassagePage />} />
          <Route path="/barbearia" element={<BarberPage />} />
          <Route path="/reservas" element={<Navigate to="/locacao" replace />} />
          <Route path="/guias" element={<Guias />} />
          <Route path="/guias/:slug" element={<GuideDetails />} />
          <Route path="/regras" element={<Rules />} />
          <Route path="/cardapio" element={<Menu />} />
          <Route path="/menu" element={<Navigate to="/cardapio" replace />} />
          <Route path="/combos" element={<Combos />} />
          <Route path="/loja" element={<Loja />} />
          <Route path="/voucher" element={<Voucher />} />
          <Route path="/novo" element={<Navigate to="/voucher" replace />} />
          <Route path="/toys" element={<Toys />} />
          <Route path="/acessorios" element={<Navigate to="/toys" replace />} />
          <Route path="/membros" element={<Members />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/politicas" element={<Policies />} />
          <Route path="/compras" element={<Navigate to="/politicas" replace />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="/painel" element={<AdminDashboard />} />
          <Route path="/pdv" element={<PDV />} />
          <Route path="/pdv/espelho" element={<PDVEspelhoPage />} />
          
          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
    </HelmetProvider>
  );
}
