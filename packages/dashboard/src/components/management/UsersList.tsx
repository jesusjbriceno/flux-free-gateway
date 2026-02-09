import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { UserForm } from './UserForm';
import { User as UserIcon, Shield, Pencil, Trash2 } from 'lucide-react';

import type { User, Role } from '../../../../api/src/types';

interface Props {
  translations: {
    user?: string;
    cancel?: string;
    save?: string;
    role?: string;
    actions?: string;
    edit?: string;
    delete?: string;
    confirmDelete?: string;
    errorLoading?: string;
    rootWarning?: string;
  };
}

export const UsersList = ({ translations }: Props) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined);

  const fetchUsers = async () => {
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/users`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch users');
      
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();

    const handleAddUser = () => {
      setSelectedUser(undefined);
      setIsModalOpen(true);
    };

    window.addEventListener('aura:add-user', handleAddUser);
    return () => window.removeEventListener('aura:add-user', handleAddUser);
  }, []);

  const handleSubmit = async (data: any) => {
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const url = selectedUser 
        ? `${apiUrl}/api/v1/admin/users/${selectedUser.id}`
        : `${apiUrl}/api/v1/admin/users`;
      
      const method = selectedUser ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) throw new Error(`Failed to ${selectedUser ? 'update' : 'create'} user`);
      
      await fetchUsers();
      setIsModalOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al actualizar');
    }
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`${translations.confirmDelete || '¿Estás seguro de eliminar?'} ${email}`)) return;
    
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete user');
      await fetchUsers();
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
        ⚠️ {translations.errorLoading || 'Error al cargar usuarios'}: {error}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto -mx-4 md:mx-0 bg-white/40 dark:bg-slate-900/40 rounded-[1.5rem] md:rounded-[2.5rem] border border-white/10 glass-card">
        <table className="w-full text-left min-w-[600px] md:min-w-0">
          <thead>
            <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.user || 'User'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">{translations.role || 'Role'}</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest text-right">{translations.actions || 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg ${user.role === 'ROOT' ? 'bg-indigo-600' : 'bg-blue-500'}`}>
                      {user.role === 'ROOT' ? <Shield size={20} /> : <UserIcon size={20} />}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 dark:text-gray-200">{user.name || 'User'}</p>
                      <p className="text-sm text-gray-400 underline decoration-blue-500/30">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase ${
                    user.role === 'ROOT' || user.role === 'ADMIN'
                      ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                      : 'bg-gray-500/20 text-gray-600 dark:text-gray-400'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex gap-2 justify-end">
                    <button 
                      onClick={() => {
                        setSelectedUser(user);
                        setIsModalOpen(true);
                      }}
                      className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-blue-500 hover:text-white transition-all text-gray-400 group/btn"
                      title={translations.edit || "Editar Usuario"}
                    >
                      <Pencil size={18} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                    </button>
                    {user.role !== 'ROOT' && (
                      <button 
                        onClick={() => handleDelete(user.id, user.email)}
                        className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-red-500 hover:text-white transition-all text-gray-400 group/btn"
                        title={translations.delete || "Eliminar Usuario"}
                      >
                        <Trash2 size={18} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setSelectedUser(undefined);
        }} 
        title={selectedUser ? "Editar Usuario" : "Autorizar Email"}
      >
          <UserForm 
            user={selectedUser!}
            onSubmit={handleSubmit}
            onCancel={() => {
              setIsModalOpen(false);
              setSelectedUser(undefined);
            }}
            translations={{
              userLabel: translations.user || 'Usuario',
              roleLabel: translations.role || 'Rol de Usuario',
              admin: 'Administrador',
              app: 'Aplicación',
              rootWarning: translations.rootWarning || '⚠️ El rol ROOT no se puede degradar manualmente por seguridad.',
              cancel: translations.cancel || 'Cancelar',
              save: translations.edit || 'Actualizar Permisos',
              saving: 'Guardando...'
            }}
          />
      </Modal>
    </>
  );
};
