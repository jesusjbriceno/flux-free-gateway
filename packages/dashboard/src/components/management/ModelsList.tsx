import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { ModelForm } from './ModelForm';

interface AIModel {
  id: string;
  name: string;
  provider: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ERROR';
  priority: number;
  config?: any;
}

interface Props {
  translations: {
    priority: string;
    add?: string;
  };
}

export const ModelsList = ({ translations }: Props) => {
  const [models, setModels] = useState<AIModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<AIModel | null>(null);

  const fetchModels = async () => {
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/models`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch models');
      
      const data = await response.json();
      setModels(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();

    // Listen for add button click from parent Astro component
    const addBtn = document.getElementById('add-model-btn');
    if (addBtn) {
      const handleClick = () => {
        setSelectedModel(null);
        setIsModalOpen(true);
      };
      addBtn.addEventListener('click', handleClick);
      return () => addBtn.removeEventListener('click', handleClick);
    }
  }, []);

  const handleSubmit = async (data: any) => {
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const url = selectedModel 
        ? `${apiUrl}/api/v1/admin/models/${selectedModel.id}` 
        : `${apiUrl}/api/v1/admin/models`;
      
      const method = selectedModel ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to save model');
      }

      await fetchModels();
      setIsModalOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al guardar');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este modelo?')) return;
    
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/models/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete model');
      await fetchModels();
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
        ⚠️ Error al cargar modelos: {error}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden bg-white/40 dark:bg-slate-900/40 rounded-[2.5rem] border border-white/10 glass-card">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Model</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Provider</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Status</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.priority}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {models.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-8 py-12 text-center opacity-60">
                  <p className="text-xl font-bold mb-2">No hay modelos registrados</p>
                  <p className="text-sm">Configura tu primer modelo para empezar a usar Aura.</p>
                </td>
              </tr>
            ) : (
              models.map((model) => (
                <tr key={model.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-black/20 border border-slate-100 dark:border-white/5 flex items-center justify-center font-black text-slate-400 group-hover:text-blue-500 transition-colors shadow-inner">
                        {model.provider[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 dark:text-gray-200">{model.name}</p>
                        <p className="text-xs text-gray-400 uppercase tracking-widest font-bold opacity-70">ID: {model.id.substring(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{model.provider}</span>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase ${
                      model.status === 'ACTIVE' 
                        ? 'bg-green-500/10 text-green-600 border border-green-500/20' 
                        : 'bg-gray-500/10 text-gray-600 border border-gray-500/20'
                    }`}>
                      {model.status}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-lg font-black text-gray-700 dark:text-gray-300">{model.priority}</span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex gap-2 justify-end">
                      <button 
                        onClick={() => {
                          setSelectedModel(model);
                          setIsModalOpen(true);
                        }}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 hover:bg-blue-500 hover:text-white transition-all text-gray-400"
                        title="Editar Modelo"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button 
                        onClick={() => handleDelete(model.id)}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 hover:bg-red-500 hover:text-white transition-all text-gray-400"
                        title="Eliminar Modelo"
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
        title={selectedModel ? 'Editar Modelo AI' : 'Nuevo Modelo AI'}
      >
        <ModelForm 
          initialData={selectedModel}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>
    </>
  );
};
