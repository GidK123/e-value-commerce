import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { auth, db } from '@/lib/firebase';

import type { UserRole } from '../shared/types';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  role: UserRole | null;
  roleLoading: boolean;
  roleError: string;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [roleError, setRoleError] = useState('');

  useEffect(() => {
    let unsubscribeRole = () => {};
    const unsubscribeAuth = onAuthStateChanged(auth, (nextUser) => {
      unsubscribeRole();
      setUser(nextUser);
      setLoading(false);

      if (!nextUser) {
        setRole(null);
        setRoleLoading(false);
        setRoleError('');
        return;
      }

      setRoleLoading(true);
      setRoleError('');
      unsubscribeRole = onSnapshot(
        doc(db, 'users', nextUser.uid),
        (snapshot) => {
          const nextRole = snapshot.data()?.role;
          setRole(nextRole === 'admin' ? 'admin' : 'customer');
          setRoleLoading(false);
        },
        (snapshotError) => {
          setRole(null);
          setRoleLoading(false);
          setRoleError(snapshotError.message);
        },
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeRole();
    };
  }, []);

  const value = useMemo(
    () => ({ user, loading, role, roleLoading, roleError }),
    [loading, role, roleError, roleLoading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
