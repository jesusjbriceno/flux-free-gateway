import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { ModelForm } from './ModelForm';
import { Cpu, Pencil, Trash2 } from 'lucide-react';

import type { AIModel, Status } from '../../../../api/src/types';

interface Props {
  translations: {
    priority: string;
    add?: string;
    model?: string;
    provider?: string;
    status?: string;
    actions?: string;
    noModels?: string;
    noModelsHelp?: string;
    edit?: string;
    delete?: string;
    confirmDelete?: string;
    errorLoading?: string;
  };
}

export const ModelsList = ({ translations }: Props) => {
  const [models, setModels] = useState<AIModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<AIModel | undefined>(undefined);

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
        setSelectedModel(undefined);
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

  const handleToggleStatus = async (model: AIModel) => {
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      const newStatus = model.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      
      const response = await fetch(`${apiUrl}/api/v1/admin/models/${model.id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) throw new Error('Failed to update status');
      
      // Update local state for immediate feedback
      setModels(prev => prev.map(m => m.id === model.id ? { ...m, status: newStatus as any } : m));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al cambiar estado');
      await fetchModels(); // Revert on failure
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(translations.confirmDelete || '¿Estás seguro de eliminar este modelo?')) return;
    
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
        ⚠️ {translations.errorLoading || 'Error al cargar modelos'}: {error}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto -mx-4 md:mx-0 bg-white/40 dark:bg-slate-900/40 rounded-[1.5rem] md:rounded-[2.5rem] border border-white/10 glass-card">
        <table className="w-full text-left min-w-[700px] md:min-w-0">
          <thead>
            <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.model || 'Model'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.provider || 'Provider'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.status || 'Status'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.priority}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest text-right">{translations.actions || 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {models.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-8 py-12 text-center opacity-60">
                  <p className="text-xl font-bold mb-2">{translations.noModels || 'No hay modelos registrados'}</p>
                  <p className="text-sm">{translations.noModelsHelp || 'Configura tu primer modelo para empezar a usar Aura.'}</p>
                </td>
              </tr>
            ) : (
              models.map((model) => (
                <tr key={model.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-black/20 border border-slate-100 dark:border-white/5 flex items-center justify-center font-black text-xl shadow-inner group-hover:scale-110 transition-transform duration-500">
                        {model.provider === 'openai' ? '🤖' : model.provider === 'anthropic' ? '🧠' : model.provider === 'google' ? '🎨' : model.provider === 'groq' ? '⚡' : model.provider === 'cerebras' ? '🚀' : '🛠️'}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 dark:text-gray-200">{model.name}</p>
                        <p className="text-xs text-gray-400 uppercase tracking-widest font-bold opacity-70">ID: {model.id.substring(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-sm font-bold text-gray-600 dark:text-gray-400 capitalize">{model.provider}</span>
                  </td>
                  <td className="px-8 py-6">
                    <button
                      onClick={() => handleToggleStatus(model)}
                      className="group/toggle flex items-center gap-3 focus:outline-none"
                    >
                      <div className={`relative w-12 h-6 rounded-full transition-all duration-500 p-1 flex items-center shadow-inner ${
                        model.status === 'ACTIVE' 
                          ? 'bg-green-500/80 shadow-green-900/40' 
                          : 'bg-gray-400/40 dark:bg-white/10'
                      }`}>
                        <div className={`w-4 h-4 rounded-full bg-white shadow-lg transform transition-transform duration-500 flex items-center justify-center ${
                          model.status === 'ACTIVE' ? 'translate-x-6' : 'translate-x-0'
                        }`}>
                          {model.status === 'ACTIVE' && <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />}
                        </div>
                      </div>
                      <span className={`text-[10px] font-black tracking-widest uppercase transition-colors duration-500 ${
                        model.status === 'ACTIVE' ? 'text-green-600 dark:text-green-400' : 'text-gray-400 opacity-50'
                      }`}>
                        {model.status}
                      </span>
                    </button>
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
                        className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-blue-500 hover:text-white transition-all text-gray-400 group/btn"
                        title={translations.edit || "Editar Modelo"}
                      >
                        <Pencil size={18} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                      <button 
                        onClick={() => handleDelete(model.id)}
                        className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-red-500 hover:text-white transition-all text-gray-400 group/btn"
                        title={translations.delete || "Eliminar Modelo"}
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
        title={selectedModel ? 'Editar Modelo AI' : 'Nuevo Modelo AI'}
      >
        <ModelForm 
          initialData={selectedModel}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
          translations={{
            selectProvider: translations.model || 'Seleccionar Proveedor',
            modelId: translations.model || 'ID del Modelo',
            priority: translations.priority || 'Prioridad',
            apiKey: 'API Key / Secret',
            baseUrl: 'Base URL',
            status: translations.status || 'Estado',
            active: 'Activo',
            inactive: 'Inactivo',
            cancel: 'Cancelar',
            save: 'Guardar',
            update: 'Actualizar',
            placeholderApiKey: 'sk-...',
            placeholderBaseUrl: 'https://api.openai.com/v1'
          }}
        />
      </Modal>
    </>
  );
};
