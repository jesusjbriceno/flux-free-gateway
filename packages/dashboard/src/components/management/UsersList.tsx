import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { UserForm } from './UserForm';

interface User {
  id: string;
  email: string;
  name?: string;
  role: string;
}

export const UsersList = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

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
  }, []);

  const handleSubmit = async (data: any) => {
    if (!selectedUser) return;
    
    try {
      const apiUrl = import.meta.env.PUBLIC_API_URL || '';
      const token = localStorage.getItem('aura_token');
      
      const response = await fetch(`${apiUrl}/api/v1/admin/users/${selectedUser.id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) throw new Error('Failed to update user');
      
      await fetchUsers();
      setIsModalOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al actualizar');
    }
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`¿Estás seguro de eliminar a ${email} de la whitelist?`)) return;
    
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
        ⚠️ Error al cargar usuarios: {error}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden bg-white/40 dark:bg-slate-900/40 rounded-[2.5rem] border border-white/10 glass-card">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-black/20">
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">User</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest">Role</th>
              <th className="px-8 py-5 text-sm font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl premium-gradient flex items-center justify-center text-white font-bold">
                      {user.email[0].toUpperCase()}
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
                      className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 hover:bg-blue-500 hover:text-white transition-all text-gray-400"
                      title="Editar Usuario"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                    {user.role !== 'ROOT' && (
                      <button 
                        onClick={() => handleDelete(user.id, user.email)}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 hover:bg-red-500 hover:text-white transition-all text-gray-400"
                        title="Eliminar Usuario"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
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
        onClose={() => setIsModalOpen(false)} 
        title="Editar Usuario"
      >
        {selectedUser && (
          <UserForm 
            user={selectedUser}
            onSubmit={handleSubmit}
            onCancel={() => setIsModalOpen(false)}
          />
        )}
      </Modal>
    </>
  );
};
