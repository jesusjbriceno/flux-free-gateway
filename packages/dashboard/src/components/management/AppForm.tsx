import React, { useState } from 'react';
import type { Application, Status } from '../../../../api/src/types';

interface AppFormProps {
  initialData?: Application;
  onSubmit: (data: Partial<Application>) => Promise<any>;
  onCancel: () => void;
  onRotateSecret?: () => Promise<any>;
  translations: {
    appName: string;
    appNamePlaceholder: string;
    status: string;
    active: string;
    inactive: string;
    rotateSecret: string;
    rotateConfirm: string;
    cancel: string;
    update: string;
    register: string;
    saving: string;
    successRegistered: string;
    successRegenerated: string;
    saveSecurely: string;
    close: string;
  };
}

export const AppForm: React.FC<AppFormProps> = ({ initialData, onSubmit, onCancel, onRotateSecret, translations }) => {
  const [formData, setFormData] = useState<Partial<Application>>({
    name: initialData?.name || '',
    status: (initialData?.status || 'ACTIVE') as Status
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ client_id: string; client_secret: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await onSubmit(formData);
      if (!initialData) {
        setResult(data);
      } else {
        onCancel();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRotate = async () => {
    if (!onRotateSecret || !confirm(translations.rotateConfirm)) return;
    setLoading(true);
    try {
      const data = await onRotateSecret();
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="space-y-6 animate-in slide-in-from-bottom duration-500">
        <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-[2rem] text-center">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-green-500/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h3 className="text-xl font-black text-green-600 dark:text-green-400 font-outfit">
            {initialData ? translations.successRegenerated : translations.successRegistered}
          </h3>
          <p className="text-sm text-green-700/60 dark:text-green-400/60 mt-1">{translations.saveSecurely}</p>
        </div>

        <div className="space-y-4">
          <div className="p-5 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Client ID</label>
            <code className="text-sm font-mono font-bold text-blue-500 break-all">{result.client_id}</code>
          </div>
          <div className="p-5 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Client Secret</label>
            <code className="text-sm font-mono font-bold text-indigo-500 break-all">{result.client_secret}</code>
          </div>
        </div>

        <button
          onClick={onCancel}
          className="w-full py-4 mt-2 rounded-2xl bg-slate-800 text-white font-black tracking-widest uppercase hover:bg-slate-900 transition-all font-outfit"
        >
          {translations.close}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.appName}</label>
        <input 
          type="text"
          required
          autoFocus
          value={formData.name}
          onChange={e => setFormData({...formData, name: e.target.value})}
          className="w-full px-5 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold text-base"
          placeholder="E.g. Internal Chatbot, Mobile App..."
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.status}</label>
        <div className="grid grid-cols-2 gap-3 p-1 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl">
          <button
            type="button"
            onClick={() => setFormData({...formData, status: 'ACTIVE'})}
            className={`py-2.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all ${formData.status === 'ACTIVE' ? 'bg-green-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Activo
          </button>
          <button
            type="button"
            onClick={() => setFormData({...formData, status: 'INACTIVE'})}
            className={`py-2.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all ${formData.status === 'INACTIVE' ? 'bg-slate-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Inactivo
          </button>
        </div>
      </div>

      {initialData && onRotateSecret && (
        <div className="pt-2">
          <button
            type="button"
            onClick={handleRotate}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-red-500/20 text-red-500 font-black tracking-widest uppercase hover:bg-red-500/5 transition-all flex items-center justify-center gap-3"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/><path d="M16 10V5h5"/><path d="M21 5l-5 5"/></svg>
            {translations.rotateSecret}
          </button>
        </div>
      )}

      <div className="flex gap-4 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-6 py-3 rounded-xl border border-gray-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all text-sm"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading || !formData.name}
          className="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-black tracking-wide hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 disabled:opacity-50 text-sm"
        >
          {loading ? 'Guardando...' : initialData ? 'Actualizar' : 'Registrar'}
        </button>
      </div>
    </form>
  );
};
