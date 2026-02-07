import React, { useState } from 'react';

interface ModelFormProps {
  initialData?: any;
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
}

export const ModelForm: React.FC<ModelFormProps> = ({ initialData, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    provider: initialData?.provider || 'OpenAI',
    providerKey: initialData?.providerKey || '',
    priority: initialData?.priority || 0,
    status: initialData?.status || 'ACTIVE',
    config: initialData?.config || {}
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Nombre del Modelo</label>
          <input 
            type="text"
            required
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
            className="w-full px-5 py-4 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold"
            placeholder="gpt-4o, claude-3-opus..."
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Proveedor</label>
          <select 
            value={formData.provider}
            onChange={e => setFormData({...formData, provider: e.target.value})}
            className="w-full px-5 py-4 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold appearance-none"
          >
            <option value="OpenAI">OpenAI</option>
            <option value="Anthropic">Anthropic</option>
            <option value="Google">Google (Gemini)</option>
            <option value="Mistral">Mistral</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Proveedor API Key (o Secret)</label>
        <input 
          type="password"
          required={!initialData}
          value={formData.providerKey}
          onChange={e => setFormData({...formData, providerKey: e.target.value})}
          className="w-full px-5 py-4 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono"
          placeholder={initialData ? "••••••••••••••••" : "sk-..."}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Prioridad (0-100)</label>
          <input 
            type="number"
            min="0"
            max="100"
            value={formData.priority}
            onChange={e => setFormData({...formData, priority: parseInt(e.target.value)})}
            className="w-full px-5 py-4 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold"
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Estado</label>
          <div className="flex p-1 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl">
            <button
              type="button"
              onClick={() => setFormData({...formData, status: 'ACTIVE'})}
              className={`flex-1 py-3 rounded-xl text-xs font-black tracking-widest uppercase transition-all ${formData.status === 'ACTIVE' ? 'bg-green-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Activo
            </button>
            <button
              type="button"
              onClick={() => setFormData({...formData, status: 'INACTIVE'})}
              className={`flex-1 py-3 rounded-xl text-xs font-black tracking-widest uppercase transition-all ${formData.status === 'INACTIVE' ? 'bg-slate-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Inactivo
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-4 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-8 py-4 rounded-2xl border border-gray-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-8 py-4 rounded-2xl bg-blue-600 text-white font-black tracking-wide hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50"
        >
          {loading ? 'Guardando...' : initialData ? 'Actualizar Modelo' : 'Crear Modelo'}
        </button>
      </div>
    </form>
  );
};
