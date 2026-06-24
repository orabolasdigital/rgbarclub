import React, { useState } from 'react';
import { Tabs } from '../ui/Tabs';
import { AdminClippingConfig } from './AdminClippingConfig';
import { AdminGruposConfig } from './AdminGruposConfig';
import { AdminMidiasConfig } from './AdminMidiasConfig';
import { AdminHeader } from './ui/AdminHeader';
import { AdminGuiasList } from './guias/AdminGuiasList';
import { AdminGuiasEditor } from './guias/AdminGuiasEditor';
import { collection, addDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export function AdminGuiasConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'guias' | 'clipping' | 'midias' | 'grupos'>('guias');
  const [editingGuide, setEditingGuide] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);

  const handleEdit = (guide: any) => {
     setEditingGuide(guide);
     setIsEditing(true);
  };

  const handleDuplicate = async (guide: any) => {
     try {
         const { id, ...data } = guide;
         const copy = {
            ...data,
            title: `${data.title} - Cópia`,
            status: 'draft',
            createdAt: Date.now(),
            slug: ''
         };
         await addDoc(collection(db, 'guides'), copy);
         // Render trigger update not strictly needed if we just let the child refresh
         // A simple hack to force child re-render: setActiveTab to guias again.
         setActiveTab('clipping'); setTimeout(() => setActiveTab('guias'), 10);
     } catch (e) {
         console.error(e);
         alert('Erro ao duplicar.');
     }
  };

  const handleSave = async (data: any) => {
      try {
          if (data.id) {
             const { id, ...rest } = data;
             rest.dataUltimaAtualizacao = Date.now();
             await setDoc(doc(db, 'guides', id), rest, { merge: true });
          } else {
             data.createdAt = Date.now();
             await addDoc(collection(db, 'guides'), data);
          }
          setIsEditing(false);
          setEditingGuide(null);
      } catch (e) {
          console.error(e);
          throw e;
      }
  };

  if (isEditing) {
     return <AdminGuiasEditor item={editingGuide} onSave={handleSave} onCancel={() => setIsEditing(false)} />;
  }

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
            <AdminGuiasList onEdit={handleEdit} onDuplicate={handleDuplicate} />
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
