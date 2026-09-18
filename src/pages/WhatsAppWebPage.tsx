import React from 'react';
import { AdminWhatsAppWeb } from '../components/admin/AdminWhatsAppWeb';

export function WhatsAppWebPage() {
  return (
    <div className="w-full h-full min-h-screen bg-[#111b21] flex flex-col">
      <AdminWhatsAppWeb standalone={true} />
    </div>
  );
}

export default WhatsAppWebPage;
