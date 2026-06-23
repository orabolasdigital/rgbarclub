import React, { useState } from 'react';
import { GenericCrud, CrudSchema } from './GenericCrud';
import { Tabs } from '../ui/Tabs';
import { AdminClippingConfig } from './AdminClippingConfig';
import { AdminGruposConfig } from './AdminGruposConfig';
import { AdminMidiasConfig } from './AdminMidiasConfig';
import { AdminHeader } from './ui/AdminHeader';

export function AdminGuiasConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'guias' | 'clipping' | 'midias' | 'grupos'>('guias');

  const guiasSchema: CrudSchema = {
    collectionName: "guides",
    title: "Guias (Blog)",
    fields: [
      { name: "title", label: "Título do Guia", type: "text", required: true },
      { name: "excerpt", label: "Resumo Curto", type: "textarea" },
      { name: "imageUrl", label: "Imagem de Capa (WebP)", type: "image" },
      { name: "content", label: "Conteúdo (Visual)", type: "richtext", required: true },
      { name: "links", label: "Links", type: "textarea" },
      { name: "buttons", label: "Botões", type: "textarea" },
      { name: "html", label: "HTML Customizado", type: "textarea" },
      { name: "seo", label: "Configuração SEO (Meta Desc, Title, etc)", type: "textarea" },
      { name: "keywords", label: "Palavras-chave", type: "text" },
      { name: "hashtags", label: "Hashtags (#)", type: "text" },
      { name: "relatedPosts", label: "Posts Relacionados (IDs separados por vírgula)", type: "text" }
    ],
  };

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader title="Guias" onBack={onBack} />

      <div className="p-6 md:p-10">

      <div className="mb-6">
        <Tabs
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab as any)}
          tabs={[
            { id: 'guias', label: 'CURIOSIDADES' },
            { id: 'clipping', label: 'CLIPPING' },
            { id: 'midias', label: 'MÍDIAS' },
            { id: 'grupos', label: 'GRUPOS' }
          ]}
        />
      </div>

      <div className="mt-6">
        {activeTab === 'guias' && (
          <GenericCrud schema={guiasSchema} hideHeader />
        )}
        
        {activeTab === 'clipping' && (
          <AdminClippingConfig />
        )}

        {activeTab === 'midias' && (
          <AdminMidiasConfig />
        )}

        {activeTab === 'grupos' && (
          <AdminGruposConfig />
        )}
      </div>
      </div>
    </div>
  );
}
