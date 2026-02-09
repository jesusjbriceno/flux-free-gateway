import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { AppForm } from './AppForm';
import { LayoutDashboard, Pencil, Trash2 } from 'lucide-react';
import type { Application, Status } from '../../../../api/src/types';

interface Props {
  translations: {
    application?: string;
    clientId?: string;
    cancel?: string;
    save?: string;
    status?: string;
    actions?: string;
    noApps?: string;
    noAppsHelp?: string;
    edit?: string;
    delete?: string;
    confirmDelete?: string;
    errorLoading?: string;
  };
}

export const AppsList = ({ translations }: Props) => {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | undefined>(undefined);

  const fetchApps = async () => {
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/apps`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch apps');
      
      const data = await response.json();
      setApps(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();

    // Listen for add button click from parent Astro component
    const addBtn = document.getElementById('add-app-btn');
    if (addBtn) {
      const handleClick = () => {
        setSelectedApp(undefined);
        setIsModalOpen(true);
      };
      addBtn.addEventListener('click', handleClick);
      return () => addBtn.removeEventListener('click', handleClick);
    }
  }, []);

  const handleSubmit = async (data: any) => {
    const apiUrl = import.meta.env.PUBLIC_API_URL || '';
    const token = localStorage.getItem('aura_token');
    
    const url = selectedApp 
      ? `${apiUrl}/api/v1/admin/apps/${selectedApp.id}` 
      : `${apiUrl}/api/v1/admin/apps`;
    
    const method = selectedApp ? 'PATCH' : 'POST';

    const response = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to save app');
    
    const result = await response.json();
    await fetchApps();
    return result; 
  };

  const handleRotateSecret = async () => {
    if (!selectedApp) return;
    const apiUrl = import.meta.env.PUBLIC_API_URL || '';
    const token = localStorage.getItem('aura_token');
    
    const response = await fetch(`${apiUrl}/api/v1/admin/apps/${selectedApp.id}/rotate-secret`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) throw new Error('Failed to rotate secret');
    const result = await response.json();
    await fetchApps();
    return result;
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`${translations.confirmDelete || '¿Estás seguro de eliminar?'} "${name}"`)) return;
    
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/apps/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete app');
      await fetchApps();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 bg-gray-200 dark:bg-white/5 rounded-2xl"></div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-center font-bold">
        ⚠️ {translations.errorLoading || 'Error al cargar aplicaciones'}: {error}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto -mx-4 md:mx-0 bg-white/40 dark:bg-slate-900/40 rounded-[1.5rem] md:rounded-[2.5rem] border border-white/10 glass-card">
        <table className="w-full text-left min-w-[700px] md:min-w-0">
          <thead>
            <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.application || 'Application'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.clientId || 'Client ID'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.status || 'Status'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest text-right">{translations.actions || 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {apps.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-12 text-center opacity-60">
                  <p className="text-xl font-bold mb-2">{translations.noApps || 'No hay aplicaciones registradas'}</p>
                  <p className="text-sm">{translations.noAppsHelp || 'Registra tu primera aplicación para obtener credenciales de acceso API.'}</p>
                </td>
              </tr>
            ) : (
              apps.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-500 shadow-inner group-hover:scale-110 transition-transform duration-500">
                        <LayoutDashboard size={20} strokeWidth={2.5} />
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 dark:text-gray-200">{app.name}</p>
                        <p className="text-xs text-gray-400 font-mono opacity-70">ID: {app.id.substring(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <code className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-slate-50 dark:bg-black/40 px-2 py-1 rounded-md border border-slate-100 dark:border-white/5">{app.clientId}</code>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase shadow-sm ${
                      app.status === 'ACTIVE' 
                        ? 'bg-green-500/10 text-green-600 border border-green-500/20' 
                        : 'bg-gray-500/10 text-gray-600 border border-gray-500/20'
                    }`}>
                      {app.status || 'ACTIVE'}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex gap-2 justify-end">
                      <button 
                        onClick={() => {
                          setSelectedApp(app);
                          setIsModalOpen(true);
                        }}
                        className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-blue-500 hover:text-white transition-all text-gray-400 group/btn"
                        title={translations.edit || "Editar Aplicación"}
                      >
                        <Pencil size={18} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                      <button 
                        onClick={() => handleDelete(app.id, app.name)}
                        className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-red-500 hover:text-white transition-all text-gray-400 group/btn"
                        title={translations.delete || "Eliminar Aplicación"}
                      >
                        <Trash2 size={18} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={selectedApp ? 'Editar Aplicación' : 'Registrar Aplicación'}
      >
        <AppForm 
          initialData={selectedApp}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          onRotateSecret={selectedApp ? handleRotateSecret : undefined}
          translations={{
            appName: translations.application || 'Nombre de la Aplicación',
            appNamePlaceholder: 'E.g. Internal Chatbot...',
            status: translations.status || 'Estado',
            active: 'Activo',
            inactive: 'Inactivo',
            rotateSecret: 'Regenerar Secret',
            rotateConfirm: '¿Estás seguro de regenerar el Client Secret? Las aplicaciones actuales que lo usen dejarán de funcionar hasta que lo actualices.',
            cancel: translations.cancel || 'Cancelar',
            update: translations.edit || 'Actualizar Aplicación',
            register: 'Registrar Aplicación',
            saving: 'Guardando...',
            successRegistered: '¡Aplicación Registrada!',
            successRegenerated: '¡Secreto Regenerado!',
            saveSecurely: 'Guarda estas credenciales en un lugar seguro. No se volverán a mostrar.',
            close: 'Cerrar'
          }}
        />
      </Modal>
    </>
  );
};
