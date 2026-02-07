import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { AppForm } from './AppForm';

interface Application {
  id: string;
  name: string;
  clientId: string;
  status?: string;
  clientSecret?: string;
}

export const AppsList = () => {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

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
        setSelectedApp(null);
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
    if (!confirm(`¿Estás seguro de eliminar la aplicación "${name}"? Esta acción no se puede deshacer.`)) return;
    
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
        ⚠️ Error al cargar aplicaciones: {error}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden bg-white/40 dark:bg-slate-900/40 rounded-[2.5rem] border border-white/10 glass-card">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Application</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Client ID</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Status</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {apps.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-12 text-center opacity-60">
                  <p className="text-xl font-bold mb-2">No hay aplicaciones registradas</p>
                  <p className="text-sm">Registra tu primera aplicación para obtener credenciales de acceso API.</p>
                </td>
              </tr>
            ) : (
              apps.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-500 shadow-inner group-hover:scale-110 transition-transform duration-500">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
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
                        className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 hover:bg-blue-500 hover:text-white transition-all text-gray-400"
                        title="Editar Aplicación"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                      </button>
                      <button 
                        onClick={() => handleDelete(app.id, app.name)}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 hover:bg-red-500 hover:text-white transition-all text-gray-400"
                        title="Eliminar Aplicación"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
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
        />
      </Modal>
    </>
  );
};
