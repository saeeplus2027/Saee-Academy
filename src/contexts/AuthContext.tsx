import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getIdTokenResult,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  appleProvider,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { AuthProviderType, DegreeType, UserProfile } from '../types/academy';
import { sanitizeText } from '../utils/subscriptionSeason';

const PRIMARY_ADMIN_EMAIL = 'aboodfakhri2004@gmail.com';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAuthReady: boolean;
  isAdmin: boolean;
  isAuthModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  requireAuth: (onAuthed: () => void, reason?: string) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshVerificationState: () => Promise<boolean>;
  updateBasicProfile: (data: {
    displayName: string;
    phone: string;
    universityMajor: string;
    degreeType: DegreeType | '';
  }) => Promise<void>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  requestEmailUpdate: (newEmail: string, currentPassword?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const email = (firebaseUser.email || '').trim().toLowerCase();
    let adminFlag = false;
    try {
      const token = await getIdTokenResult(firebaseUser);
      adminFlag = token.claims.admin === true || (firebaseUser.emailVerified && email === PRIMARY_ADMIN_EMAIL.toLowerCase());
    } catch { adminFlag = firebaseUser.emailVerified && email === PRIMARY_ADMIN_EMAIL.toLowerCase(); }

    if (firebaseUser.emailVerified && !adminFlag) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (adminSnap.exists()) {
          adminFlag = true;
        }
      } catch {
        // Not an admin or not readable; keep false
      }
    }
    setIsAdmin(adminFlag);

    if (!firebaseUser.emailVerified) {
      setProfile({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || email.split('@')[0] || 'طالب',
        email: firebaseUser.email || '',
        provider: (firebaseUser.providerData[0]?.providerId as AuthProviderType) || 'password',
      });
      return;
    }

    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const existingSnap = await getDoc(userRef);
      const rawProvider = firebaseUser.providerData[0]?.providerId || 'password';
      const provider: AuthProviderType =
        rawProvider === 'google.com' || rawProvider === 'apple.com'
          ? rawProvider
          : 'password';
      const safeName = sanitizeText(
        firebaseUser.displayName || email.split('@')[0] || 'طالب جديد',
        120,
      );
      const safeEmail = sanitizeText(firebaseUser.email || 'user@sai-academy.local', 200);

      if (!existingSnap.exists()) {
        const newProfile = {
          uid: firebaseUser.uid,
          displayName: safeName,
          email: safeEmail,
          phone: '',
          universityMajor: '',
          degreeType: '' as const,
          provider,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile({
          uid: firebaseUser.uid,
          displayName: safeName,
          email: safeEmail,
          phone: '',
          universityMajor: '',
          degreeType: '',
          provider,
        });
      } else {
        const existingData = existingSnap.data() as UserProfile;
        if (existingData.email !== safeEmail) {
          await updateDoc(userRef, {
            email: safeEmail,
            updatedAt: serverTimestamp(),
          });
          setProfile({ ...existingData, email: safeEmail });
        } else {
          setProfile(existingData);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await syncUserProfile(firebaseUser);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, [syncUserProfile]);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason || null);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const requireAuth = useCallback(
    (onAuthed: () => void, reason?: string) => {
      if (!user) {
        openAuthModal(
          reason || 'يرجى تسجيل الدخول أو إنشاء حساب للوصول إلى المواد والتخصصات والاشتراكات.',
        );
        return;
      }
      onAuthed();
    },
    [user, openAuthModal],
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const signInWithApple = useCallback(async () => {
    await signInWithPopup(auth, appleProvider);
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: sanitizeText(name, 120) });
      await sendEmailVerification(cred.user);
      setIsAuthModalOpen(false);
      setAuthModalReason(null);
    },
    [],
  );

  const resendVerification = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshVerificationState = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed.emailVerified) {
      await syncUserProfile(refreshed);
      return true;
    }
    return false;
  }, [syncUserProfile]);

  const updateBasicProfile = useCallback(
    async (data: {
      displayName: string;
      phone: string;
      universityMajor: string;
      degreeType: DegreeType | '';
    }) => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('يجب تسجيل الدخول أولاً.');
      }
      if (!currentUser.emailVerified) {
        throw new Error('يرجى تأكيد بريدك الإلكتروني أولاً قبل تعديل البيانات.');
      }

      const cleanName = sanitizeText(data.displayName, 120);
      if (!cleanName) {
        throw new Error('يرجى إدخال الاسم الكامل.');
      }
      const cleanPhone = sanitizeText(data.phone, 40);
      const cleanMajor = sanitizeText(data.universityMajor, 120);
      const cleanDegree: DegreeType | '' =
        data.degreeType === 'diploma' || data.degreeType === 'bachelor'
          ? data.degreeType
          : '';

      if (currentUser.displayName !== cleanName) {
        await updateProfile(currentUser, { displayName: cleanName });
        setUser(auth.currentUser);
      }

      const userRef = doc(db, 'users', currentUser.uid);
      try {
        await updateDoc(userRef, {
          displayName: cleanName,
          phone: cleanPhone,
          universityMajor: cleanMajor,
          degreeType: cleanDegree,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanName,
                phone: cleanPhone,
                universityMajor: cleanMajor,
                degreeType: cleanDegree,
              }
            : null,
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
    },
    [],
  );

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('يجب تسجيل الدخول بحساب بريد إلكتروني لتغيير كلمة المرور.');
      }
      const cred = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, cred);
      await updatePassword(currentUser, newPassword);
    },
    [],
  );

  const requestEmailUpdate = useCallback(
    async (newEmail: string, currentPassword?: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('يجب تسجيل الدخول أولاً.');
      }
      const trimmedEmail = newEmail.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        throw new Error('يرجى إدخال بريد إلكتروني صحيح.');
      }

      const hasPassword = currentUser.providerData.some((p) => p.providerId === 'password');
      if (hasPassword && currentUser.email) {
        if (!currentPassword) {
          throw new Error('يرجى إدخال كلمة المرور الحالية لتأكيد تغيير البريد الإلكتروني.');
        }
        const cred = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(currentUser, cred);
      }

      try {
        await verifyBeforeUpdateEmail(currentUser, trimmedEmail);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'auth/requires-recent-login' && !hasPassword) {
          const isApple = currentUser.providerData.some((p) => p.providerId === 'apple.com');
          await reauthenticateWithPopup(
            currentUser,
            isApple ? appleProvider : googleProvider,
          );
          await verifyBeforeUpdateEmail(currentUser, trimmedEmail);
        } else {
          throw err;
        }
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthReady,
        isAdmin,
        isAuthModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        requireAuth,
        signInWithGoogle,
        signInWithApple,
        signInWithEmail,
        registerWithEmail,
        resendVerification,
        refreshVerificationState,
        updateBasicProfile,
        changeUserPassword,
        requestEmailUpdate,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
