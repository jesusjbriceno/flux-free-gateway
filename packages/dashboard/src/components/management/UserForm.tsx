import React, { useState } from 'react';
import { useToast } from '../ui/Toast';
import type { User, Role, Lang } from '../../../../api/src/types';

interface UserFormProps {
  user: User;
  onSubmit: (data: Partial<User>) => Promise<void>;
  onCancel: () => void;
  translations: {
    userLabel: string;
    roleLabel: string;
    admin: string;
    app: string;
    rootWarning: string;
    cancel: string;
    save: string;
    saving: string;
  };
}

export const UserForm: React.FC<UserFormProps> = ({ user, onSubmit, onCancel, translations }) => {
  const isNew = !user?.id;
  const [role, setRole] = useState<Role>(user?.role || 'ADMIN');
  const [email, setEmail] = useState(user?.email || '');
  const [name, setName] = useState(user?.name || '');
  const [langPreference, setLangPreference] = useState<Lang>(user?.lang_preference as Lang || 'ES');
  const [loading, setLoading] = useState(false);
  const { warning } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isNew && !email.endsWith('@gmail.com')) {
      warning('Solo se permiten correos de @gmail.com');
      return;
    }
    setLoading(true);
    try {
      await onSubmit(isNew 
        ? { email, role: 'ADMIN', name, lang_preference: langPreference } 
        : { role }
      );
    } finally {
      setLoading(false);
    }
  };

  const LANGS = [
    { id: 'ES', name: 'Español' },
    { id: 'EN', name: 'English' },
    { id: 'IT', name: 'Italiano' },
    { id: 'FR', name: 'Français' },
    { id: 'PT', name: 'Português' },
    { id: 'DE', name: 'Deutsch' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isNew ? (
        <>
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Nombre Completo</label>
            <input 
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold text-sm"
              placeholder="Juan Pérez"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Email (solo @gmail.com)</label>
            <input 
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold text-sm"
              placeholder="ejemplo@gmail.com"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Preferencia de Idioma</label>
            <select
              value={langPreference}
              onChange={e => setLangPreference(e.target.value as Lang)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold text-sm appearance-none"
            >
              {LANGS.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-black/40 rounded-2xl border border-gray-100 dark:border-white/5">
          <div className="w-12 h-12 rounded-xl premium-gradient flex items-center justify-center text-white font-black text-xl">
            {(user.name || user.email)[0].toUpperCase()}
          </div>
          <div>
            <p className="font-black text-slate-800 dark:text-white">{user.name || translations.userLabel}</p>
            <p className="text-sm text-slate-400">{user.email}</p>
          </div>
        </div>
      )}

      {!isNew && ( // Role selection logic
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.roleLabel}</label>
          <div className="grid grid-cols-2 gap-3 p-1 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl">
            <button
              type="button"
              onClick={() => setRole('ADMIN')}
              className={`py-2.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all ${role === 'ADMIN' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
            >
              {translations.admin}
            </button>
            <button
              type="button"
              onClick={() => setRole('APP')}
              disabled={user?.role === 'ROOT'}
              className={`py-2.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all ${role === 'APP' ? 'bg-slate-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600 disabled:opacity-30'}`}
            >
              {translations.app}
            </button>
          </div>
          {user.role === 'ROOT' && (
            <p className="text-[10px] text-amber-500 font-bold mt-2 ml-1">⚠️ {translations.rootWarning}</p>
          )}
        </div>
      )}

      <div className="flex gap-4 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-6 py-3 rounded-xl border border-gray-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all text-sm"
        >
          {translations.cancel}
        </button>
        <button
          type="submit"
          disabled={loading || (!isNew && user?.role === 'ROOT')}
          className="flex-1 px-6 py-3 rounded-xl bg-blue-600 text-white font-black tracking-wide hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 text-sm"
        >
          {loading ? translations.saving : translations.save}
        </button>
      </div>
    </form>
  );
};
