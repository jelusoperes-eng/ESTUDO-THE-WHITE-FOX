import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ErrorNotebookPage } from './components/ErrorNotebookPage';
import { FoxChatModule } from './components/FoxChatModule';
import { Header } from './components/Header';
import {
  LaserColorId,
  LaserPenOverlay,
  loadSavedLaserColor,
  saveLaserColor,
} from './components/LaserPenOverlay';
import { MateriasModule } from './components/MateriasModule';
import { OnboardingModal } from './components/OnboardingModal';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PomodoroAlertModal } from './components/PomodoroAlertModal';
import { ProfileEditorModal, SettingsModalTab } from './components/ProfileEditorModal';
import { QuestionBankModule } from './components/QuestionBankModule';
import { ScheduleAndErrorsModule } from './components/ScheduleAndErrorsModule';
import { SimuladosModule } from './components/SimuladosModule';
import { useAuthAndRanking } from './hooks/useAuthAndRanking';
import { useFirestoreWorkspaceSync } from './hooks/useFirestoreWorkspaceSync';
import { usePcmgStore } from './hooks/usePcmgStore';
import { AppTab, Discipline, ErrorNotebookEntry, StudyStage, UserProfile } from './types/pcmg';

export default function App() {
  const store = usePcmgStore();
  const auth = useAuthAndRanking();

  useFirestoreWorkspaceSync({
    firebaseUser: auth.firebaseUser,
    authUser: auth.currentUser,
    store,
  });

  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [settingsModalTab, setSettingsModalTab] = useState<SettingsModalTab>('profile');
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [simuladoLocked, setSimuladoLocked] = useState(false);
  const [laserEnabled, setLaserEnabled] = useState(false);
  const [laserColor, setLaserColor] = useState<LaserColorId>(() => loadSavedLaserColor());
  const [bankInitialDiscipline, setBankInitialDiscipline] = useState<Discipline | 'Todas'>(
    'Todas'
  );
  const [pendingQuickLaunch, setPendingQuickLaunch] = useState<{
    discipline: Discipline;
    stage: StudyStage;
    promptText: string;
  } | null>(null);

  const handleChangeLaserColor = useCallback((nextColor: LaserColorId) => {
    setLaserColor(nextColor);
    saveLaserColor(nextColor);
  }, []);

  const openSettings = useCallback((tab: SettingsModalTab = 'profile') => {
    setSettingsModalTab(tab);
    setIsProfileOpen(true);
  }, []);

  const lastSyncedUserKeyRef = useRef<string>('');

  // Sync authenticated account fields into local store profile whenever auth user updates
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      lastSyncedUserKeyRef.current = '';
      return;
    }
    const signature = JSON.stringify([
      user.uid,
      user.displayName,
      user.cargoAlvo,
      user.horasPorDia,
      user.turnoHorario,
      user.onboardingDone,
      user.avatarUrl,
      user.bio,
    ]);
    if (lastSyncedUserKeyRef.current === signature) return;
    lastSyncedUserKeyRef.current = signature;

    store.updateProfile({
      nomeGuerra: user.displayName || user.fullName || 'Guerreiro',
      cargoAlvo: user.cargoAlvo || 'PCMG — Investigador de Polícia I',
      horasPorDia: user.horasPorDia || 3,
      turnoHorario: user.turnoHorario || '07:00',
      onboardingDone: user.role === 'admin' ? true : Boolean(user.onboardingDone),
      avatarUrl: user.avatarUrl,
      bio: user.bio || '',
    });
  }, [auth.currentUser, store.updateProfile]);

  const currentUid = auth.currentUser?.uid;
  const currentRole = auth.currentUser?.role;
  const currentStatus = auth.currentUser?.status;
  const currentOnboardingDone = auth.currentUser?.onboardingDone;
  const currentDisplayName = auth.currentUser?.displayName;
  const currentAvatarUrl = auth.currentUser?.avatarUrl;
  const currentBio = auth.currentUser?.bio;
  const currentCargoAlvo = auth.currentUser?.cargoAlvo;

  // Sync study metrics and weekly badge to Tactical Ranking in real time
  useEffect(() => {
    if (!currentUid) return;
    const isAuthorized = currentRole === 'admin' || currentStatus === 'approved';
    const isReadyForRanking = currentRole === 'admin' || Boolean(currentOnboardingDone);
    if (!isAuthorized || !isReadyForRanking) return;

    const timer = window.setTimeout(() => {
      auth.syncMetricsToRanking({
        displayName: store.profile.nomeGuerra || currentDisplayName || 'Guerreiro',
        avatarUrl: store.profile.avatarUrl || currentAvatarUrl || '',
        bio: store.profile.bio ?? currentBio ?? '',
        cargoAlvo: store.profile.cargoAlvo || currentCargoAlvo || store.activeCareerConfig.label,
        stats: store.stats,
        weeklySkillProgress: store.weeklySkillProgress,
        flagranteConfirmado: false,
      });
    }, 100);

    return () => window.clearTimeout(timer);
  }, [
    currentUid,
    currentRole,
    currentStatus,
    currentOnboardingDone,
    currentDisplayName,
    currentAvatarUrl,
    currentBio,
    currentCargoAlvo,
    auth.syncMetricsToRanking,
    store.stats,
    store.weeklySkillProgress,
    store.activeCareerConfig.label,
    store.profile.nomeGuerra,
    store.profile.avatarUrl,
    store.profile.bio,
    store.profile.cargoAlvo,
  ]);

  const handleSaveProfile = useCallback(
    (next: UserProfile) => {
      store.updateProfile(next);
      if (auth.currentUser) {
        auth.updateAccountProfile({
          displayName: next.nomeGuerra,
          avatarUrl: next.avatarUrl,
          bio: next.bio || '',
          cargoAlvo: next.cargoAlvo,
          horasPorDia: next.horasPorDia,
          turnoHorario: next.turnoHorario,
          onboardingDone: next.onboardingDone,
        });
      }
    },
    [auth, store]
  );

  const handleCompleteOnboarding = useCallback(
    async (data: { displayName: string; avatarUrl: string; bio: string; cargoAlvo: string }) => {
      await auth.updateAccountProfile({
        displayName: data.displayName,
        avatarUrl: data.avatarUrl,
        bio: data.bio,
        cargoAlvo: data.cargoAlvo,
        onboardingDone: true,
      });
      store.updateProfile({
        ...store.profile,
        nomeGuerra: data.displayName,
        avatarUrl: data.avatarUrl,
        bio: data.bio,
        cargoAlvo: data.cargoAlvo,
        onboardingDone: true,
      });
    },
    [auth, store]
  );

  const handleTrainDisciplineInBank = (discipline: Discipline) => {
    setBankInitialDiscipline(discipline);
    setActiveTab('bank');
  };

  const handleStudyErrorWithFox = (entry: ErrorNotebookEntry) => {
    setPendingQuickLaunch({
      discipline: entry.question.discipline,
      stage: 1,
      promptText: `Tutor Fox, preciso revisar um ponto que errei no meu Caderno de Erros (${store.activeCareerConfig.shortLabel}):\n- Matéria: ${entry.question.discipline}\n- Assunto/Tipo: ${entry.question.topic}\n- Eu marquei a alternativa ${entry.lastSelectedLetter}, mas o gabarito era ${entry.question.correctLetter}.\n\nMe dê um Guia Didático em 5 blocos sobre esse detalhe e depois me mande 1 questão inédita estilo ${store.activeCareerConfig.banca} para fixar!`,
    });
    setActiveTab('fox');
  };

  const pendingApprovalsCount = useMemo(
    () => auth.adminUsers.filter((u) => u.status === 'pending').length,
    [auth.adminUsers]
  );

  // Loading state while verifying session / Firebase Auth
  if (!auth.authReady) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6 text-center"
        style={{ backgroundColor: '#070B14', color: '#F8FAFC' }}
      >
        <div
          className="mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 bg-white p-1 animate-pulse"
          style={{
            borderColor: '#D4AF37',
          }}
        >
          <img
            src="/assets/aistudio/Captura_de_tela_2026-12-02_092217_c016fbe3.png"
            alt="Logo Tutor Fox"
            className="h-full w-full object-contain"
          />
        </div>
        <p className="font-display text-lg font-extrabold tracking-tight">Tutor Fox</p>
        <p className="mt-1 text-xs text-slate-400">Verificando credenciais de acesso...</p>
      </div>
    );
  }

  // Gate: Unauthenticated, pending approval, or rejected users see AuthGateScreen
  const isUserApproved =
    auth.currentUser &&
    (auth.currentUser.role === 'admin' || auth.currentUser.status === 'approved');

  if (!isUserApproved || !auth.currentUser) {
    return (
      <AuthGateScreen
        currentUser={auth.currentUser}
        adminStatus={auth.adminStatus}
        onLoginGoogle={auth.loginWithGoogle}
        onLoginEmailPassword={auth.loginWithEmailPassword}
        onBootstrapAdmin={auth.bootstrapAdminPassword}
        onRegisterRequest={auth.registerAccount}
        onCheckStatus={auth.refreshSession}
        onLogout={auth.logout}
      />
    );
  }

  const showOnboardingGate =
    auth.currentUser.role !== 'admin' && !auth.currentUser.onboardingDone;

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={store.theme}
        onToggleTheme={store.toggleTheme}
        profile={store.profile}
        activeCareerConfig={store.activeCareerConfig}
        onOpenProfile={openSettings}
        simuladoLocked={simuladoLocked}
        isAdmin={auth.currentUser.role === 'admin'}
        pendingApprovalsCount={pendingApprovalsCount}
        onOpenAdminPanel={() => setIsAdminOpen(true)}
        onLogout={auth.logout}
        laserEnabled={laserEnabled}
        laserColor={laserColor}
        onToggleLaser={() => setLaserEnabled((v) => !v)}
      />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'overview' && (
          <OverviewDashboard
            profile={store.profile}
            activeCareerConfig={store.activeCareerConfig}
            onSaveProfile={handleSaveProfile}
            stats={store.stats}
            weeklySkillProgress={store.weeklySkillProgress}
            accuracyRate={store.accuracyRate}
            pendingErrorsCount={store.pendingErrorsCount}
            dueReviewsCount={store.dueReviewsCount}
            bottlenecks={store.bottlenecks}
            weeklyCronograma={store.weeklyCronograma}
            onToggleWeeklyCheck={store.toggleWeeklyCronogramaCheck}
            onUpdateWeeklyRowField={store.updateWeeklyCronogramaField}
            onUpdateExecutionRuleField={store.updateExecutionRuleField}
            onResetWeeklyChecks={store.resetWeeklyChecks}
            onRestoreDefaultCronograma={store.restoreDefaultCronograma}
            onApplySuggestedCronograma={store.applySuggestedCronograma}
            onNavigate={setActiveTab}
            onTrainDisciplineInBank={handleTrainDisciplineInBank}
            onOpenProfile={openSettings}
            pomodoroPhase={store.pomodoroPhase}
            pomodoroCompletedBlocks={store.pomodoroCompletedBlocks}
            pomodoroSecondsLeft={store.pomodoroSecondsLeft}
            pomodoroTotalSeconds={store.pomodoroTotalSeconds}
            pomodoroRunning={store.pomodoroRunning}
            longBreakMinutes={store.longBreakMinutes}
            onSetLongBreakMinutes={store.setLongBreakMinutes}
            onTogglePomodoro={store.togglePomodoro}
            onResetPomodoro={store.resetPomodoro}
            onSwitchPomodoroPhase={store.switchPomodoroPhase}
            studySessionActive={store.studySessionActive}
            studySessionElapsedSeconds={store.studySessionElapsedSeconds}
            liveStudyDeltaSeconds={store.liveStudyDeltaSeconds}
            autoTabTimeEnabled={store.autoTabTimeEnabled}
            onToggleAutoTabTime={store.toggleAutoTabTime}
            onLogManualStudyTime={store.logManualStudyTime}
            lastStudySummary={store.lastStudySummary}
            onStartStudySession={store.startStudySession}
            onToggleStudyPause={store.toggleStudyPause}
            onEndStudySession={store.endStudySession}
            soundEnabled={store.soundEnabled}
            ranking={auth.ranking}
            currentUserUid={auth.currentUser.uid}
          />
        )}

        {activeTab === 'fox' && (
          <FoxChatModule
            profile={store.profile}
            careerConfig={store.activeCareerConfig}
            materiasCatalog={store.materiasCatalog}
            referenceSources={store.referenceSources}
            didacticGuides={store.didacticGuides}
            customQuestions={store.customQuestions}
            activeStage={store.activeStage}
            onSelectStage={store.setActiveStage}
            chatHistory={store.chatHistory}
            setChatHistory={store.setChatHistory}
            onRecordAnswer={store.recordQuestionAnswer}
            onSaveGuide={store.saveDidacticGuide}
            onSaveToNotebook={store.saveGuideToSubtopicNotebook}
            onAddCustomQuestions={store.addCustomQuestions}
            soundEnabled={store.soundEnabled}
            onToggleSound={() => store.setSoundEnabled((v) => !v)}
            simuladoLocked={simuladoLocked}
            pendingQuickLaunch={pendingQuickLaunch}
            onConsumeQuickLaunch={() => setPendingQuickLaunch(null)}
            onGoToSimulados={() => setActiveTab('simulados')}
            stats={store.stats}
            accuracyRate={store.accuracyRate}
            bottlenecks={store.bottlenecks}
          />
        )}

        {activeTab === 'bank' && (
          <QuestionBankModule
            key={`${store.activeCareerId}-${bankInitialDiscipline}`}
            profile={store.profile}
            careerConfig={store.activeCareerConfig}
            materiasCatalog={store.materiasCatalog}
            referenceSources={store.referenceSources}
            initialDiscipline={bankInitialDiscipline}
            customQuestions={store.customQuestions}
            onAddCustomQuestion={store.addCustomQuestion}
            onAddCustomQuestions={store.addCustomQuestions}
            errorNotebook={store.errorNotebook}
            onToggleErrorStatus={store.toggleErrorStatus}
            onRecordAnswer={store.recordQuestionAnswer}
            soundEnabled={store.soundEnabled}
          />
        )}

        {activeTab === 'simulados' && (
          <SimuladosModule
            profile={store.profile}
            careerConfig={store.activeCareerConfig}
            referenceSources={store.referenceSources}
            customQuestions={store.customQuestions}
            simuladoHistory={store.simuladoHistory}
            onSaveAttempt={store.saveSimuladoAttempt}
            onRecordAnswer={store.recordQuestionAnswer}
            onLockChange={setSimuladoLocked}
          />
        )}

        {activeTab === 'agenda' && (
          <ScheduleAndErrorsModule
            profile={store.profile}
            careerConfig={store.activeCareerConfig}
            weeklyCronograma={store.weeklyCronograma}
            onToggleWeeklyCheck={store.toggleWeeklyCronogramaCheck}
            onUpdateWeeklyRowField={store.updateWeeklyCronogramaField}
            onUpdateExecutionRuleField={store.updateExecutionRuleField}
            onResetWeeklyChecks={store.resetWeeklyChecks}
            onRestoreDefaultCronograma={store.restoreDefaultCronograma}
            onApplySuggestedCronograma={store.applySuggestedCronograma}
            reviews={store.reviews}
            onToggleReview={store.toggleReviewComplete}
            editalTopics={store.editalTopics}
            onToggleEditalField={store.toggleEditalTopicField}
            bottlenecks={store.bottlenecks}
            errorNotebook={store.errorNotebook}
            onTrainDisciplineInBank={handleTrainDisciplineInBank}
            onOpenErrorNotebook={() => setActiveTab('caderno')}
            soundEnabled={store.soundEnabled}
          />
        )}

        {activeTab === 'materias' && (
          <MateriasModule
            materiasCatalog={store.materiasCatalog}
            careerConfig={store.activeCareerConfig}
            didacticGuides={store.didacticGuides}
            referenceSources={store.referenceSources}
            customQuestions={store.customQuestions}
            nomeGuerra={store.profile.nomeGuerra}
            onToggleCheck={store.toggleMateriaCheck}
            onAddSubject={store.addMateriaSubject}
            onUpdateSubject={store.updateMateriaSubject}
            onDeleteSubject={store.deleteMateriaSubject}
            onAddItem={store.addMateriaItem}
            onUpdateItem={store.updateMateriaItem}
            onDeleteItem={store.deleteMateriaItem}
            onRestoreDefault={store.restoreDefaultMaterias}
            onSaveGuide={store.saveDidacticGuide}
            onSaveToNotebook={store.saveGuideToSubtopicNotebook}
            onAddCustomQuestions={store.addCustomQuestions}
            onRecordAnswer={store.recordQuestionAnswer}
            onAddOrUpdateSource={store.addOrUpdateReferenceSource}
            onToggleSourceActive={store.toggleReferenceSourceActive}
            onDeleteSource={store.deleteReferenceSource}
          />
        )}

        {activeTab === 'caderno' && (
          <ErrorNotebookPage
            profile={store.profile}
            careerConfig={store.activeCareerConfig}
            errorNotebook={store.errorNotebook}
            dueReviewsCount={store.dueReviewsCount}
            soundEnabled={store.soundEnabled}
            onToggleReviewed={store.markErrorReviewed}
            onUpdateNote={store.updateErrorDifficultyNote}
            onBackToOverview={() => setActiveTab('overview')}
            onOpenScheduleReviews={() => setActiveTab('agenda')}
            onTrainDisciplineInBank={handleTrainDisciplineInBank}
            onStudyErrorWithFox={handleStudyErrorWithFox}
          />
        )}
      </main>

      <ProfileEditorModal
        isOpen={isProfileOpen}
        initialTab={settingsModalTab}
        onClose={() => setIsProfileOpen(false)}
        profile={store.profile}
        onSaveProfile={handleSaveProfile}
        activeCareerId={store.activeCareerId}
        activeCareerConfig={store.activeCareerConfig}
        soundEnabled={store.soundEnabled}
        onToggleSound={() => store.setSoundEnabled((v) => !v)}
        stats={store.stats}
        weeklySkillProgress={store.weeklySkillProgress}
        materiasCatalog={store.materiasCatalog}
        referenceSources={store.referenceSources}
        onAddOrUpdateSource={store.addOrUpdateReferenceSource}
        onToggleSourceActive={store.toggleReferenceSourceActive}
        onDeleteSource={store.deleteReferenceSource}
        laserColor={laserColor}
        onChangeLaserColor={handleChangeLaserColor}
      />

      <LaserPenOverlay
        enabled={laserEnabled}
        color={laserColor}
        onRequestDisable={() => setLaserEnabled(false)}
      />

      <PomodoroAlertModal
        alert={store.pomodoroAlert}
        soundEnabled={store.soundEnabled}
        onStartBreak={store.confirmStartPomodoroBreak}
        onRestartFocus={store.restartPomodoroFocusFromAlert}
        onDismiss={store.dismissPomodoroAlert}
      />

      <OnboardingModal
        isOpen={showOnboardingGate}
        user={auth.currentUser}
        onComplete={handleCompleteOnboarding}
      />

      {auth.currentUser.role === 'admin' && (
        <AdminPanelModal
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          users={auth.adminUsers}
          emailLogs={auth.emailLogs}
          onApprove={auth.approveUser}
          onReject={auth.rejectUser}
          onUpdateUser={auth.updateUserManually}
          onRefresh={auth.refreshAdminUsers}
        />
      )}
    </div>
  );
}
