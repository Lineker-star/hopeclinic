'use client';
import { createContext, useContext } from 'react';

/** Current admin, available to every dashboard page. */
export interface AdminMe { adminId: string; name: string; email: string; role: string }
export const AdminContext = createContext<AdminMe | null>(null);
export const useAdmin = () => useContext(AdminContext);
