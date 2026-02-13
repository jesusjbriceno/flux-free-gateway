import React, { useState, useMemo } from 'react';
import { Lock, Globe, Save, X, RefreshCw } from 'lucide-react';
import type { AIModel, Status } from '../../../../api/src/types';

interface ModelFormProps {
  initialData?: AIModel;
  onSubmit: (data: Partial<AIModel>) => Promise<void>;
  onCancel: () => void;
  translations: {
    selectProvider: string;
    modelId: string;
    priority: string;
    apiKey: string;
    baseUrl: string;
    status: string;
    active: string;
    inactive: string;
    cancel: string;
    save: string;
    update: string;
    placeholderApiKey: string;
    placeholderBaseUrl: string;
  };
}

const PROVIDERS = [
  { 
    id: 'openai', 
    name: 'OpenAI', 
    icon: '🤖', 
    description: 'GPT-4o, GPT-3.5 Turbo',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo']
  },
  { 
    id: 'anthropic', 
    name: 'Anthropic', 
    icon: '🧠', 
    description: 'Claude 3.5 Sonnet, Opus',
    models: ['claude-3-5-sonnet-20240620', 'claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307']
  },
  { 
    id: 'google', 
    name: 'Google', 
    icon: '🎨', 
    description: 'Gemini 1.5 Pro, Flash',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro']
  },
  { 
    id: 'groq', 
    name: 'Groq', 
    icon: '⚡', 
    description: 'Llama 3, Mixtral (Fast)',
    models: ['llama3-70b-8192', 'llama3-8b-8204', 'mixtral-8x7b-32768', 'gemma-7b-it']
  },
  { 
    id: 'cerebras', 
    name: 'Cerebras', 
    icon: '🚀', 
    description: 'Llama 3.1 (Ultra Fast)',
    models: ['llama3.1-70b', 'llama3.1-8b']
  },
  { 
    id: 'openrouter', 
    name: 'OpenRouter', 
    icon: '🌐', 
    description: 'Acceso a +100 modelos',
    models: ['openai/gpt-4o', 'anthropic/claude-3.5-sonnet', 'meta-llama/llama-3.1-405b']
  },
  { 
    id: 'other', 
    name: 'Otro / Local', 
    icon: '🛠️', 
    description: 'Ollama, LocalAI, etc.',
    models: []
  }
];

export const ModelForm: React.FC<ModelFormProps> = ({ initialData, onSubmit, onCancel, translations }) => {
  const [formData, setFormData] = useState<Partial<AIModel>>({
    name: initialData?.name || '',
    provider: initialData?.provider || 'openai',
    provider_key: initialData?.provider_key || '',
    priority: initialData?.priority || 0,
    status: initialData?.status || 'ACTIVE' as Status,
    config: initialData?.config || {}
  });
  const [loading, setLoading] = useState(false);

  const selectedProviderMeta = useMemo(() => 
    PROVIDERS.find(p => p.id === formData.provider) || PROVIDERS[0], 
    [formData.provider]
  );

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
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Visual Provider Selector */}
      <div className="space-y-4">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">
          {translations.selectProvider}
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setFormData({ ...formData, provider: p.id, name: p.models[0] || formData.name })}
              className={`flex flex-col items-center p-2.5 rounded-xl border transition-all group ${
                formData.provider === p.id 
                  ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20 ring-2 ring-blue-500/20' 
                  : 'bg-white/50 dark:bg-black/20 border-gray-100 dark:border-white/5 text-slate-500 dark:text-slate-400 hover:border-blue-500/50 hover:bg-blue-50/50 dark:hover:bg-blue-500/5'
              }`}
            >
              <span className="text-xl mb-1 group-hover:scale-110 transition-transform">{p.icon}</span>
              <span className="font-bold text-[10px]">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Model ID / Name */}
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.modelId}</label>
          <div className="relative">
            <input 
              type="text"
              required
              list="model-suggestions"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold text-sm"
              placeholder="Ej: gpt-4o"
            />
            <datalist id="model-suggestions">
              {selectedProviderMeta.models.map(m => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
          <p className="text-[10px] text-slate-400 ml-1 italic line-clamp-1">
            {selectedProviderMeta.description}
          </p>
        </div>

        {/* Priority */}
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.priority} (0-100)</label>
          <input 
            type="number"
            min="0"
            max="100"
            value={formData.priority}
            onChange={e => setFormData({...formData, priority: parseInt(e.target.value)})}
            className="w-full px-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-bold text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Secret / API Key */}
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.apiKey}</label>
          <div className="relative group">
            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
              <Lock size={18} />
            </div>
            <input 
              type="password"
              required={!initialData}
              value={formData.provider_key}
              onChange={e => setFormData({...formData, provider_key: e.target.value})}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm"
              placeholder={initialData ? "Dejar vacío para mantener actual" : "sk-..."}
            />
          </div>
        </div>

        {/* Base URL (Optional) */}
        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.baseUrl}</label>
          <div className="relative group">
            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
              <Globe size={18} />
            </div>
            <input 
              type="text"
              value={formData.config?.baseURL || ''}
              onChange={e => setFormData({...formData, config: { ...formData.config, baseURL: e.target.value }})}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-xs"
              placeholder="https://api.openai.com/v1"
            />
          </div>
        </div>
      </div>

      {/* Status Toggle */}
      <div className="space-y-2">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">{translations.status}</label>
        <div className="flex p-1 bg-gray-50 dark:bg-black/40 border border-gray-100 dark:border-white/5 rounded-xl w-fit min-w-[180px]">
          <button
            type="button"
            onClick={() => setFormData({...formData, status: 'ACTIVE'})}
            className={`flex-1 py-3 px-6 rounded-xl text-xs font-black tracking-widest uppercase transition-all ${formData.status === 'ACTIVE' ? 'bg-green-500 text-white shadow-lg shadow-green-500/20' : 'text-slate-400 hover:text-slate-600'}`}
          >
            {translations.active}
          </button>
          <button
            type="button"
            onClick={() => setFormData({...formData, status: 'INACTIVE'})}
            className={`flex-1 py-3 px-6 rounded-xl text-xs font-black tracking-widest uppercase transition-all ${formData.status === 'INACTIVE' ? 'bg-slate-500 text-white shadow-lg shadow-slate-500/20' : 'text-slate-400 hover:text-slate-600'}`}
          >
            {translations.inactive}
          </button>
        </div>
      </div>

      <div className="flex gap-4 pt-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-8 py-5 rounded-2xl border border-gray-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-black tracking-widest uppercase hover:bg-gray-50 dark:hover:bg-white/5 transition-all text-xs flex items-center justify-center gap-2"
        >
          <X size={16} strokeWidth={3} />
          {translations.cancel}
        </button>
        <button
          type="submit"
          disabled={loading || !formData.name}
          className="flex-1 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-black tracking-widest uppercase hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 disabled:opacity-50 text-[10px] flex items-center justify-center gap-2"
        >
          {loading ? (
            <RefreshCw size={16} strokeWidth={3} className="animate-spin" />
          ) : (
            <Save size={16} strokeWidth={3} />
          )}
          {initialData ? translations.update : translations.save}
        </button>
      </div>
    </form>
  );
};
