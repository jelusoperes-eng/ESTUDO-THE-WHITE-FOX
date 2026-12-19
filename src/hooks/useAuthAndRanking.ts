import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { computeJourneyProgress, computeWeeklySkillBadge, DEFAULT_TACTICAL_AVATAR } from '../data/rpgJourney';
import {
  ADMIN_EMAIL,
  auth,
  configureAuthPersistence,
  db,
  googleProvider,
  handleFirestoreError,
  logFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  AccountStatus,
  AuthUserRecord,
  EmailDispatchLog,
  RankingEntry,
  UserStats,
  WeeklySkillProgress,
} from '../types/pcmg';

function sortRankingList(entries: RankingEntry[]): RankingEntry[] {
  return [...entries].sort((a, b) => {
    // 1º: Quantidade de Questões Resolvidas (volume)
    if (b.questionsAnswered !== a.questionsAnswered) {
      return b.questionsAnswered - a.questionsAnswered;
    }
    // 2º: Classe Tática / Dias (constância)
    if (b.tacticalLevel !== a.tacticalLevel) {
      return b.tacticalLevel - a.tacticalLevel;
    }
    if (b.studyDaysCount !== a.studyDaysCount) {
      return b.studyDaysCount - a.studyDaysCount;
    }
    // Desempate: Maior sequência de dias (streak)
    if (b.streakDays !== a.streakDays) {
      return b.streakDays - a.streakDays;
    }
    return b.questionsCorrect - a.questionsCorrect;
  });
}

export function useAuthAndRanking() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUserRecord | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<{
    adminEmail: string;
    adminNeedsBootstrap: boolean;
    envPasscodeConfigured: boolean;
  }>({
    adminEmail: ADMIN_EMAIL,
    adminNeedsBootstrap: false,
    envPasscodeConfigured: false,
  });

  const [serverRanking, setServerRanking] = useState<RankingEntry[]>([]);
  const [firestoreRanking, setFirestoreRanking] = useState<RankingEntry[]>([]);
  const [serverAdminUsers, setServerAdminUsers] = useState<AuthUserRecord[]>([]);
  const [firestoreAdminUsers, setFirestoreAdminUsers] = useState<AuthUserRecord[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailDispatchLog[]>([]);

  const bearerRef = useRef<string | null>(null);
  bearerRef.current = bearerToken;

  const firebaseUserRef = useRef<FirebaseUser | null>(null);
  firebaseUserRef.current = firebaseUser;

  const currentUserRef = useRef<AuthUserRecord | null>(null);
  currentUserRef.current = currentUser;

  const apiFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'ESTUDO-PCMG',
      ...((options.headers as Record<string, string>) || {}),
    };
    if (bearerRef.current) {
      headers.Authorization = `Bearer ${bearerRef.current}`;
    } else if (firebaseUserRef.current) {
      try {
        const idToken = await firebaseUserRef.current.getIdToken();
        headers['X-Firebase-Token'] = idToken;
      } catch {
        // ignore
      }
    }
    return fetch(url, {
      ...options,
      credentials: 'include',
      headers,
    });
  }, []);

  const refreshAdminBootstrapStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/admin-status', { credentials: 'include' });
      if (resp.ok) {
        const data = await resp.json();
        setAdminStatus(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const resp = await apiFetch('/api/auth/me', { method: 'GET' });
      if (resp.ok) {
        const data = (await resp.json()) as {
          user: AuthUserRecord | null;
          token?: string;
          ranking?: RankingEntry[];
        };
        if (data.token) {
          bearerRef.current = data.token;
          setBearerToken(data.token);
        }
        if (Array.isArray(data.ranking)) {
          setServerRanking(data.ranking);
        }
        if (data.user) {
          setCurrentUser(data.user);
          return data.user;
        }
      }
    } catch {
      // ignore
    }
    return null;
  }, [apiFetch]);

  const ensureFirestoreGoogleUser = useCallback(async (fbUser: FirebaseUser): Promise<AuthUserRecord> => {
    const email = (fbUser.email || '').toLowerCase();
    const isAdmin = email === ADMIN_EMAIL;
    const userRef = doc(db, 'users', fbUser.uid);

    let existingData: Record<string, unknown> | null = null;
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        existingData = snap.data();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
    }

    if (!existingData) {
      const fullName = fbUser.displayName || email.split('@')[0] || 'Guerreiro';
      const displayName = (fullName.split(/\s+/)[0] || fullName).slice(0, 80);
      const payload = {
        uid: fbUser.uid,
        fullName: fullName.slice(0, 120),
        email,
        displayName,
        bio: isAdmin ? 'Administrador Geral da Tropa Tutor Fox' : '',
        avatarUrl: fbUser.photoURL || DEFAULT_TACTICAL_AVATAR,
        cargoAlvo: 'Investigador de Polícia I',
        horasPorDia: 3,
        turnoHorario: '07:00',
        role: isAdmin ? 'admin' : 'student',
        status: isAdmin ? 'approved' : 'pending',
        onboardingDone: isAdmin,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(userRef, payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
      }
    }

    const idToken = await fbUser.getIdToken();
    let syncData: { user?: AuthUserRecord; token?: string; ranking?: RankingEntry[] } = {};
    try {
      const syncResp = await fetch('/api/auth/sync-google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ESTUDO-PCMG',
        },
        credentials: 'include',
        body: JSON.stringify({ idToken }),
      });
      if (syncResp.ok) {
        syncData = (await syncResp.json()) as {
          user?: AuthUserRecord;
          token?: string;
          ranking?: RankingEntry[];
        };
        if (syncData.token) {
          bearerRef.current = syncData.token;
          setBearerToken(syncData.token);
        }
        if (Array.isArray(syncData.ranking)) {
          setServerRanking(syncData.ranking);
        }
      }
    } catch {
      // Server sync fallback handled below
    }

    // Re-read Firestore doc to respect Firestore status/onboardingDone if already approved there
    let fsDoc: Record<string, unknown> = {};
    try {
      const freshSnap = await getDoc(userRef);
      if (freshSnap.exists()) {
        fsDoc = freshSnap.data();
      }
    } catch (err) {
      logFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
    }
    const mergedUser: AuthUserRecord = {
      uid: fbUser.uid,
      fullName: String(fsDoc.fullName || syncData.user?.fullName || fbUser.displayName || email),
      email,
      displayName: String(fsDoc.displayName || syncData.user?.displayName || fbUser.displayName || 'Guerreiro'),
      bio: String(fsDoc.bio ?? syncData.user?.bio ?? ''),
      avatarUrl: String(fsDoc.avatarUrl || syncData.user?.avatarUrl || fbUser.photoURL || DEFAULT_TACTICAL_AVATAR),
      cargoAlvo: String(fsDoc.cargoAlvo || syncData.user?.cargoAlvo || 'Investigador de Polícia I'),
      horasPorDia: Number(fsDoc.horasPorDia || syncData.user?.horasPorDia || 3),
      turnoHorario: String(fsDoc.turnoHorario || syncData.user?.turnoHorario || '07:00'),
      role: isAdmin ? 'admin' : ((fsDoc.role as 'student' | 'admin') || 'student'),
      status: isAdmin
        ? 'approved'
        : ((fsDoc.status as AccountStatus) || syncData.user?.status || 'pending'),
      onboardingDone: isAdmin
        ? true
        : Boolean(fsDoc.onboardingDone ?? syncData.user?.onboardingDone ?? false),
      authProvider: 'google',
      createdAt: syncData.user?.createdAt || new Date().toISOString(),
      updatedAt: syncData.user?.updatedAt || new Date().toISOString(),
    };

    // Ensure baseline /ranking/{uid} doc exists immediately for approved/admin users
    if (mergedUser.status === 'approved' || mergedUser.role === 'admin') {
      try {
        const rankRef = doc(db, 'ranking', fbUser.uid);
        const rankSnap = await getDoc(rankRef);
        if (!rankSnap.exists()) {
          await setDoc(rankRef, {
            uid: fbUser.uid,
            displayName: (mergedUser.displayName || 'Guerreiro').slice(0, 80),
            avatarUrl: (mergedUser.avatarUrl || DEFAULT_TACTICAL_AVATAR).slice(0, 250000),
            bio: (mergedUser.bio || '').slice(0, 280),
            cargoAlvo: (mergedUser.cargoAlvo || 'Investigador de Polícia I').slice(0, 80),
            questionsAnswered: 0,
            questionsCorrect: 0,
            streakDays: 0,
            studyDaysCount: 0,
            totalStudySeconds: 0,
            tacticalLevel: 1,
            tacticalClass: 'Novato da Guilda',
            weeklyBadgeTitle: '',
            flagranteConfirmado: false,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `ranking/${fbUser.uid}`);
      }
    }

    return mergedUser;
  }, []);

  // Boot: test Firestore connection, inspect cookie session + Firebase Auth state
  useEffect(() => {
    let active = true;
    testFirestoreConnection();
    refreshAdminBootstrapStatus();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);
      firebaseUserRef.current = fbUser;

      if (fbUser && fbUser.emailVerified) {
        try {
          const user = await ensureFirestoreGoogleUser(fbUser);
          if (active) {
            setCurrentUser(user);
            setAuthReady(true);
          }
          return;
        } catch {
          // fallback to server session check
        }
      }

      const restored = await refreshSession();
      if (active) {
        if (restored) {
          setCurrentUser(restored);
        }
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [ensureFirestoreGoogleUser, refreshAdminBootstrapStatus, refreshSession]);

  // Real-time Firestore listener on current Google user's /users/{uid} document (detects Admin approval immediately!)
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const userRef = doc(db, 'users', firebaseUser.uid);
    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const isAdmin = (firebaseUser.email || '').toLowerCase() === ADMIN_EMAIL;
        setCurrentUser((prev) => ({
          uid: firebaseUser.uid,
          fullName: String(d.fullName || prev?.fullName || 'Guerreiro'),
          email: String(d.email || firebaseUser.email || ''),
          displayName: String(d.displayName || prev?.displayName || 'Guerreiro'),
          bio: String(d.bio ?? prev?.bio ?? ''),
          avatarUrl: String(d.avatarUrl || prev?.avatarUrl || DEFAULT_TACTICAL_AVATAR),
          cargoAlvo: String(d.cargoAlvo || prev?.cargoAlvo || 'Investigador de Polícia I'),
          horasPorDia: Number(d.horasPorDia || prev?.horasPorDia || 3),
          turnoHorario: String(d.turnoHorario || prev?.turnoHorario || '07:00'),
          role: isAdmin ? 'admin' : ((d.role as 'student' | 'admin') || 'student'),
          status: isAdmin ? 'approved' : ((d.status as AccountStatus) || 'pending'),
          onboardingDone: isAdmin ? true : Boolean(d.onboardingDone),
          authProvider: 'google',
          createdAt: prev?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }));
      },
      (err) => {
        logFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  const currentUid = currentUser?.uid;
  const currentStatus = currentUser?.status;
  const currentRole = currentUser?.role;

  // Real-time Ranking listener (Firestore when Google user + Server polling for unified leaderboard)
  const refreshServerRanking = useCallback(async () => {
    const active = currentUserRef.current;
    if (!active || (active.status !== 'approved' && active.role !== 'admin')) {
      return;
    }
    try {
      const resp = await apiFetch('/api/ranking', { method: 'GET' });
      if (resp.ok) {
        const data = (await resp.json()) as { ranking: RankingEntry[] };
        setServerRanking(data.ranking || []);
      }
    } catch {
      // ignore
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!currentUid || (currentStatus !== 'approved' && currentRole !== 'admin')) {
      return;
    }
    refreshServerRanking();
    const interval = window.setInterval(refreshServerRanking, 12000);
    return () => window.clearInterval(interval);
  }, [currentUid, currentStatus, currentRole, refreshServerRanking]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !currentUid) return;
    if (currentStatus !== 'approved' && currentRole !== 'admin') return;

    const q = query(collection(db, 'ranking'), where('tacticalLevel', '>=', 1), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: RankingEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            displayName: String(data.displayName || 'Guerreiro'),
            avatarUrl: String(data.avatarUrl || DEFAULT_TACTICAL_AVATAR),
            bio: String(data.bio || ''),
            cargoAlvo: String(data.cargoAlvo || 'Investigador de Polícia I'),
            questionsAnswered: Number(data.questionsAnswered || 0),
            questionsCorrect: Number(data.questionsCorrect || 0),
            streakDays: Number(data.streakDays || 0),
            studyDaysCount: Number(data.studyDaysCount || 0),
            totalStudySeconds: Number(data.totalStudySeconds || 0),
            tacticalLevel: Number(data.tacticalLevel || 1),
            tacticalClass: String(data.tacticalClass || 'Novato da Guilda'),
            weeklyBadgeTitle: String(data.weeklyBadgeTitle || ''),
            flagranteConfirmado: Boolean(data.flagranteConfirmado),
            updatedAt: new Date().toISOString(),
          };
        });
        setFirestoreRanking(items);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, 'ranking');
      }
    );
    return () => unsub();
  }, [firebaseUser, currentUid, currentStatus, currentRole]);

  // Admin: listen to server users + Firestore /users when signed in as Google Admin
  const refreshAdminUsers = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    try {
      const resp = await apiFetch('/api/admin/users', { method: 'GET' });
      if (resp.ok) {
        const data = (await resp.json()) as {
          users: AuthUserRecord[];
          emailLogs: EmailDispatchLog[];
        };
        setServerAdminUsers(data.users || []);
        setEmailLogs(data.emailLogs || []);
      }
    } catch {
      // ignore
    }
  }, [apiFetch, currentUser]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'admin') return;
    refreshAdminUsers();
    const interval = window.setInterval(refreshAdminUsers, 10000);
    return () => window.clearInterval(interval);
  }, [currentUser, refreshAdminUsers]);

  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      (firebaseUser.email || '').toLowerCase() !== ADMIN_EMAIL
    ) {
      return;
    }
    const q = query(collection(db, 'users'), limit(200));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: AuthUserRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            fullName: String(data.fullName || 'Guerreiro'),
            email: String(data.email || ''),
            displayName: String(data.displayName || data.fullName || 'Guerreiro'),
            bio: String(data.bio || ''),
            avatarUrl: String(data.avatarUrl || DEFAULT_TACTICAL_AVATAR),
            cargoAlvo: String(data.cargoAlvo || 'Investigador de Polícia I'),
            horasPorDia: Number(data.horasPorDia || 3),
            turnoHorario: String(data.turnoHorario || '07:00'),
            role: (data.role as 'student' | 'admin') || 'student',
            status: (data.status as AccountStatus) || 'pending',
            onboardingDone: Boolean(data.onboardingDone),
            authProvider: 'google',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });
        setFirestoreAdminUsers(items);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, 'users');
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  // Merge ranking lists preferring freshest / higher metrics by uid
  const ranking = sortRankingList(
    Array.from(
      [...serverRanking, ...firestoreRanking].reduce((map, item) => {
        const existing = map.get(item.uid);
        if (!existing || item.questionsAnswered >= existing.questionsAnswered) {
          map.set(item.uid, item);
        }
        return map;
      }, new Map<string, RankingEntry>()).values()
    )
  );

  // Merge admin user lists (by uid)
  const adminUsers = Array.from(
    [...firestoreAdminUsers, ...serverAdminUsers].reduce((map, u) => {
      const existing = map.get(u.uid);
      if (!existing) {
        map.set(u.uid, u);
      } else {
        // Server list reflects email/password edits immediately; merge cleanly
        map.set(u.uid, { ...existing, ...u });
      }
      return map;
    }, new Map<string, AuthUserRecord>()).values()
  );

  const loginWithGoogle = useCallback(
    async (rememberMe: boolean) => {
      await configureAuthPersistence(rememberMe);
      const result = await signInWithPopup(auth, googleProvider);
      if (!result.user) {
        throw new Error('Falha na autenticação com Google.');
      }
      setFirebaseUser(result.user);
      firebaseUserRef.current = result.user;
      const user = await ensureFirestoreGoogleUser(result.user);
      setCurrentUser(user);
      return user;
    },
    [ensureFirestoreGoogleUser]
  );

  const loginWithEmailPassword = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ESTUDO-PCMG',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Falha no login.');
      }
      if (data.token) {
        bearerRef.current = data.token;
        setBearerToken(data.token);
      }
      if (Array.isArray(data.ranking)) {
        setServerRanking(data.ranking);
      }
      setCurrentUser(data.user);
      return data.user as AuthUserRecord;
    },
    []
  );

  const bootstrapAdminPassword = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const resp = await fetch('/api/auth/admin-bootstrap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ESTUDO-PCMG',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Falha ao configurar senha do Administrador.');
      }
      if (data.token) {
        bearerRef.current = data.token;
        setBearerToken(data.token);
      }
      if (Array.isArray(data.ranking)) {
        setServerRanking(data.ranking);
      }
      await refreshAdminBootstrapStatus();
      setCurrentUser(data.user);
      return data.user as AuthUserRecord;
    },
    [refreshAdminBootstrapStatus]
  );

  const registerAccount = useCallback(
    async (fullName: string, email: string, password: string, confirmPassword: string) => {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ESTUDO-PCMG',
        },
        credentials: 'include',
        body: JSON.stringify({ fullName, email, password, confirmPassword }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Não foi possível enviar sua solicitação.');
      }
      return data as { status: 'pending'; user: AuthUserRecord; message: string };
    },
    []
  );

  const updateAccountProfile = useCallback(
    async (updates: {
      displayName?: string;
      fullName?: string;
      bio?: string;
      avatarUrl?: string;
      cargoAlvo?: string;
      horasPorDia?: number;
      turnoHorario?: string;
      onboardingDone?: boolean;
    }) => {
      const resp = await apiFetch('/api/auth/profile', {
        method: 'POST',
        body: JSON.stringify(updates),
      });
      const data = await resp.json();
      if (resp.ok && data.user) {
        setCurrentUser(data.user);
        if (Array.isArray(data.ranking)) {
          setServerRanking(data.ranking);
        }
      }

      if (firebaseUserRef.current && firebaseUserRef.current.emailVerified) {
        const uid = firebaseUserRef.current.uid;
        try {
          await updateDoc(doc(db, 'users', uid), {
            ...(updates.displayName ? { displayName: updates.displayName.slice(0, 80) } : {}),
            ...(updates.fullName ? { fullName: updates.fullName.slice(0, 120) } : {}),
            ...(typeof updates.bio === 'string' ? { bio: updates.bio.slice(0, 280) } : {}),
            ...(updates.avatarUrl ? { avatarUrl: updates.avatarUrl.slice(0, 250000) } : {}),
            ...(updates.cargoAlvo ? { cargoAlvo: updates.cargoAlvo.slice(0, 80) } : {}),
            ...(typeof updates.horasPorDia === 'number' ? { horasPorDia: updates.horasPorDia } : {}),
            ...(updates.turnoHorario ? { turnoHorario: updates.turnoHorario.slice(0, 10) } : {}),
            ...(typeof updates.onboardingDone === 'boolean'
              ? { onboardingDone: updates.onboardingDone }
              : {}),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
      }
    },
    [apiFetch]
  );

  const syncMetricsToRanking = useCallback(
    async (params: {
      displayName: string;
      avatarUrl: string;
      bio: string;
      cargoAlvo: string;
      stats: UserStats;
      weeklySkillProgress: WeeklySkillProgress;
      flagranteConfirmado?: boolean;
    }) => {
      const activeUser = currentUserRef.current;
      if (!activeUser || (activeUser.status !== 'approved' && activeUser.role !== 'admin')) {
        return;
      }
      const journey = computeJourneyProgress(params.stats);
      const weeklyBadge = computeWeeklySkillBadge(params.weeklySkillProgress);
      const studyDaysCount = Math.max(
        params.stats.streakDays || 0,
        Array.isArray(params.stats.studyDaysHistory) ? params.stats.studyDaysHistory.length : 0
      );

      const cleanDisplayName =
        (params.displayName || activeUser.displayName || 'Guerreiro').trim().slice(0, 80) ||
        'Guerreiro';
      const cleanCargo =
        (params.cargoAlvo || activeUser.cargoAlvo || 'Investigador de Polícia I')
          .trim()
          .slice(0, 80) || 'Investigador de Polícia I';
      const cleanTacticalClass =
        (journey.currentLevel.classe || 'Novato da Guilda').trim().slice(0, 80) ||
        'Novato da Guilda';
      const rawAvatar = params.avatarUrl || activeUser.avatarUrl || DEFAULT_TACTICAL_AVATAR;
      const safeAvatar = rawAvatar.length <= 250000 ? rawAvatar : DEFAULT_TACTICAL_AVATAR;

      const payload = {
        displayName: cleanDisplayName,
        avatarUrl: safeAvatar,
        bio: (params.bio ?? activeUser.bio ?? '').slice(0, 280),
        cargoAlvo: cleanCargo,
        questionsAnswered: Math.max(0, params.stats.totalAnswered || 0),
        questionsCorrect: Math.max(0, params.stats.totalCorrect || 0),
        streakDays: Math.max(0, params.stats.streakDays || 0),
        studyDaysCount: Math.max(0, studyDaysCount),
        totalStudySeconds: Math.max(0, params.stats.totalStudySeconds || 0),
        tacticalLevel: Math.max(1, Math.min(10, journey.currentLevel.level || 1)),
        tacticalClass: cleanTacticalClass,
        weeklyBadgeTitle: (weeklyBadge.earnedBranch?.branch.badgeTitle || '').slice(0, 80),
        flagranteConfirmado: Boolean(params.flagranteConfirmado),
      };

      const optimisticEntry: RankingEntry = {
        uid: activeUser.uid,
        ...payload,
        updatedAt: new Date().toISOString(),
      };

      setServerRanking((prev) => {
        const filtered = prev.filter((item) => item.uid !== activeUser.uid);
        return sortRankingList([...filtered, optimisticEntry]);
      });

      try {
        const resp = await apiFetch('/api/ranking/sync', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { ranking: RankingEntry[] };
          if (Array.isArray(data.ranking) && data.ranking.length > 0) {
            setServerRanking(data.ranking);
          }
        }
      } catch {
        // ignore network hiccup, optimistic entry remains visible
      }

      if (firebaseUserRef.current && firebaseUserRef.current.emailVerified) {
        const uid = firebaseUserRef.current.uid;
        try {
          await setDoc(doc(db, 'ranking', uid), {
            uid,
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.WRITE, `ranking/${uid}`);
        }
      }
    },
    [apiFetch]
  );

  const approveUser = useCallback(
    async (user: AuthUserRecord): Promise<EmailDispatchLog | undefined> => {
      const resp = await apiFetch('/api/admin/approve', {
        method: 'POST',
        body: JSON.stringify({
          uid: user.uid,
          fallbackInfo: {
            email: user.email,
            fullName: user.fullName,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Erro ao aprovar usuário.');
      }

      if (
        firebaseUserRef.current &&
        firebaseUserRef.current.emailVerified &&
        (firebaseUserRef.current.email || '').toLowerCase() === ADMIN_EMAIL
      ) {
        try {
          const targetRef = doc(db, 'users', user.uid);
          const snap = await getDoc(targetRef);
          if (snap.exists()) {
            await updateDoc(targetRef, {
              status: 'approved',
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-Firebase email/password user might not exist in Firestore /users
        }
      }

      await refreshAdminUsers();
      await refreshServerRanking();
      return data.emailLog as EmailDispatchLog | undefined;
    },
    [apiFetch, refreshAdminUsers, refreshServerRanking]
  );

  const rejectUser = useCallback(
    async (user: AuthUserRecord) => {
      const resp = await apiFetch('/api/admin/reject', {
        method: 'POST',
        body: JSON.stringify({
          uid: user.uid,
          fallbackInfo: {
            email: user.email,
            fullName: user.fullName,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Erro ao recusar usuário.');
      }

      if (
        firebaseUserRef.current &&
        firebaseUserRef.current.emailVerified &&
        (firebaseUserRef.current.email || '').toLowerCase() === ADMIN_EMAIL
      ) {
        try {
          const targetRef = doc(db, 'users', user.uid);
          const snap = await getDoc(targetRef);
          if (snap.exists()) {
            await updateDoc(targetRef, {
              status: 'rejected',
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // ignore
        }
      }

      await refreshAdminUsers();
      await refreshServerRanking();
    },
    [apiFetch, refreshAdminUsers, refreshServerRanking]
  );

  const updateUserManually = useCallback(
    async (payload: {
      uid: string;
      fullName: string;
      displayName: string;
      email: string;
      cargoAlvo: string;
      bio: string;
      status: AccountStatus;
      newPassword?: string;
    }) => {
      const resp = await apiFetch('/api/admin/update-user', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Erro ao salvar alterações do usuário.');
      }

      if (
        firebaseUserRef.current &&
        firebaseUserRef.current.emailVerified &&
        (firebaseUserRef.current.email || '').toLowerCase() === ADMIN_EMAIL
      ) {
        try {
          const targetRef = doc(db, 'users', payload.uid);
          const snap = await getDoc(targetRef);
          if (snap.exists()) {
            await updateDoc(targetRef, {
              fullName: payload.fullName.slice(0, 120),
              displayName: payload.displayName.slice(0, 80),
              cargoAlvo: payload.cargoAlvo.slice(0, 80),
              bio: payload.bio.slice(0, 280),
              status: payload.status,
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // ignore
        }
      }

      await refreshAdminUsers();
      await refreshServerRanking();
      return data.user as AuthUserRecord;
    },
    [apiFetch, refreshAdminUsers, refreshServerRanking]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'ESTUDO-PCMG' },
        credentials: 'include',
      });
    } catch {
      // ignore
    }
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    bearerRef.current = null;
    setBearerToken(null);
    setFirebaseUser(null);
    setCurrentUser(null);
    setServerAdminUsers([]);
    setFirestoreAdminUsers([]);
  }, []);

  return {
    authReady,
    currentUser,
    firebaseUser,
    adminStatus,
    ranking,
    adminUsers,
    emailLogs,
    loginWithGoogle,
    loginWithEmailPassword,
    bootstrapAdminPassword,
    registerAccount,
    refreshSession,
    updateAccountProfile,
    syncMetricsToRanking,
    approveUser,
    rejectUser,
    updateUserManually,
    refreshAdminUsers,
    logout,
  };
}
