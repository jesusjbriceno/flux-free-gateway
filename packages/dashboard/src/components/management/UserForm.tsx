import React, { useState } from 'react';

interface UserFormProps {
  user: any;
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
}

export const UserForm: React.FC<UserFormProps> = ({ user, onSubmit, onCancel }) => {
  const [role, setRole] = useState(user.role);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({ role });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-black/40 rounded-2xl border border-gray-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl premium-gradient flex items-center justify-center text-white font-black text-xl">
          {user.email[0].toUpperCase()}
        </div>
        <div>
          <p className="font-black text-slate-800 dark:text-white">{user.name || 'Usuario'}</p>
          <p className="text-sm text-slate-400">{user.email}</p>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Rol de Usuario</label>
        <div className="grid grid-cols-2 gap-3 p-1 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-2xl">
          <button
            type="button"
            onClick={() => setRole('ADMIN')}
            className={`py-4 rounded-xl text-xs font-black tracking-widest uppercase transition-all ${role === 'ADMIN' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Administrador
          </button>
          <button
            type="button"
            onClick={() => setRole('APP')}
            disabled={user.role === 'ROOT'}
            className={`py-4 rounded-xl text-xs font-black tracking-widest uppercase transition-all ${role === 'APP' ? 'bg-slate-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600 disabled:opacity-30'}`}
          >
            Aplicación
          </button>
        </div>
        {user.role === 'ROOT' && (
          <p className="text-[10px] text-amber-500 font-bold mt-2 ml-1">⚠️ El rol ROOT no se puede degradar manualmente por seguridad.</p>
        )}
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
          disabled={loading || user.role === 'ROOT'}
          className="flex-1 px-8 py-4 rounded-2xl bg-blue-600 text-white font-black tracking-wide hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50"
        >
          {loading ? 'Guardando...' : 'Actualizar Permisos'}
        </button>
      </div>
    </form>
  );
};
