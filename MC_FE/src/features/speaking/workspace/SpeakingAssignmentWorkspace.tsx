import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AlertCircle, Clock, Mic, X } from 'lucide-react';
import { Toast } from '../../../components/common/Toast';
import { useAuthStore } from '../../../store/useAuthStore';
import { type SpeakingSubmissionDto } from '../../courses/api/speakingApi';
import type { SpeakingScriptDto, SpeakingSubmissionFormat } from '../../courses/types/speakingTypes';
import { InstructorGradingFeedback } from './InstructorGradingFeedback';
import { SpeakingConfirmModals } from './SpeakingConfirmModals';
import { SpeakingRecordingBar } from './SpeakingRecordingBar';
import { SpeakingRubricGuideSection } from './SpeakingRubricGuideSection';
import { SpeakingSubmissionPanel } from './SpeakingSubmissionPanel';
import { getSpeakingDraftKey } from './speakingDraftStore';
import { SpeakingLevelTabs, TeleprompterReader } from './TeleprompterReader';
import { LearnerSpeakingWorkspaceProps } from './types';
import { useSpeakingMediaRecorder } from './useSpeakingMediaRecorder';
import { useSpeakingSubmissionFlow } from './useSpeakingSubmissionFlow';
import { useTeleprompterScroll } from './useTeleprompterScroll';

export const SpeakingAssignmentWorkspace: React.FC<LearnerSpeakingWorkspaceProps> = ({
  lesson,
  courseId,
  onMarkComplete,
  scriptOverride,
}) => {
  const user = useAuthStore((state) => state.user);

  const [submission, setSubmission] = useState<SpeakingSubmissionDto | null>(null);
  const [isLoadingSubmission, setIsLoadingSubmission] = useState<boolean>(true);
  const [scriptData, setScriptData] = useState<SpeakingScriptDto | null>(null);
  const [isLoadingScript, setIsLoadingScript] = useState<boolean>(true);
  const [learnerNote, setLearnerNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoScrollOnRecord, setAutoScrollOnRecord] = useState<boolean>(true);
  const [isRubricExpanded, setIsRubricExpanded] = useState<boolean>(true);
  const [isGuideExpanded, setIsGuideExpanded] = useState<boolean>(true);

  const instructorSampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const workspaceContainerRef = useRef<HTMLDivElement | null>(null);

  const activeScript = useMemo<SpeakingScriptDto | null>(() => {
    if (scriptData && scriptOverride) return { ...scriptOverride, ...scriptData };
    return scriptData || scriptOverride || null;
  }, [scriptData, scriptOverride]);

  const isOpenPrompt = useMemo(() => {
    const type = activeScript?.scriptType ?? scriptOverride?.scriptType;
    return type === 'OpenPrompt' || type === 2;
  }, [activeScript?.scriptType, scriptOverride?.scriptType]);

  const allowedSubmissionFormat: SpeakingSubmissionFormat =
    activeScript?.submissionFormat === 'Video' || activeScript?.submissionFormat === 'Both'
      ? activeScript.submissionFormat
      : 'Audio';

  const currentDraftKey = getSpeakingDraftKey(
    activeScript?.scriptId ?? scriptOverride?.scriptId,
    lesson?.lessonId
  );

  const teleprompter = useTeleprompterScroll({
    scriptData,
    lessonDescription: lesson?.description,
  });

  const fallbackBackgroundMusic = useMemo(
    () =>
      activeScript?.backgroundMusicId && activeScript?.backgroundMusicUrl
        ? {
            musicId: activeScript.backgroundMusicId,
            title: activeScript.backgroundMusicTitle || 'Nhạc nền bài nói',
            audioUrl: activeScript.backgroundMusicUrl,
            isSystemDefault: false,
            lessonId: activeScript.lessonId ?? null,
          }
        : null,
    [
      activeScript?.backgroundMusicId,
      activeScript?.backgroundMusicTitle,
      activeScript?.backgroundMusicUrl,
      activeScript?.lessonId,
    ]
  );

  const media = useSpeakingMediaRecorder({
    lessonId: activeScript?.lessonId ?? lesson?.lessonId,
    scriptId: activeScript?.scriptId ?? scriptOverride?.scriptId,
    defaultBackgroundMusicId: activeScript?.backgroundMusicId ?? null,
    fallbackBackgroundMusic,
    allowedSubmissionFormat,
    currentDraftKey,
    autoScrollOnRecord,
    isPlaying: teleprompter.isPlaying,
    setIsPlaying: teleprompter.setIsPlaying,
    learnerNote,
    setLearnerNote,
    setErrorMsg,
    onCollapsePanels: () => {
      setIsRubricExpanded(false);
      setIsGuideExpanded(false);
    },
    instructorSampleAudioRef,
    teleprompterRef: teleprompter.teleprompterRef,
  });

  const handleLessonReset = useCallback(() => {
    teleprompter.resetTeleprompterState();
    if (teleprompter.teleprompterRef.current) {
      teleprompter.teleprompterRef.current.scrollTop = 0;
    }
    media.clearMediaUrlsAndState();
    setLearnerNote('');
    setIsGuideExpanded(false);
    setIsRubricExpanded(true);
    if (instructorSampleAudioRef.current) {
      instructorSampleAudioRef.current.pause();
      instructorSampleAudioRef.current.currentTime = 0;
    }
  }, [teleprompter, media]);

  const flow = useSpeakingSubmissionFlow({
    lesson,
    courseId,
    userId: user?.id,
    scriptOverride,
    onMarkComplete,
    isRecording: media.isRecording,
    selectedLevel: teleprompter.selectedLevel,
    cleanScriptForScoring: teleprompter.cleanScriptForScoring,
    activeMediaFormat: media.activeMediaFormat,
    submissionMode: media.submissionMode,
    audioBlob: media.audioBlob,
    uploadedFile: media.uploadedFile,
    uploadedVideoFile: media.uploadedVideoFile,
    currentDraftKey,
    saveCurrentDraft: media.saveCurrentDraft,
    clearMediaUrlsAndState: media.clearMediaUrlsAndState,
    instructorSampleAudioRef,
    workspaceContainerRef,
    setErrorMsg,
    submission,
    setSubmission,
    isLoadingSubmission,
    setIsLoadingSubmission,
    scriptData,
    setScriptData,
    isLoadingScript,
    setIsLoadingScript,
    activeScript,
    isOpenPrompt,
    learnerNote,
    onLessonReset: handleLessonReset,
    restoreFromDraft: media.restoreFromDraft,
  });

  return (
    <div
      ref={workspaceContainerRef}
      className="flex flex-col h-full w-full bg-[#f8fafc] text-slate-900 overflow-y-auto scrollbar-thin"
    >
      {/* Top Bar: Title & Level Switcher */}
      <div className="bg-white border-b border-slate-200 px-5 py-4 md:px-8 shadow-xs sticky top-0 z-30">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-1">
              <Mic className="w-3.5 h-3.5" />
              <span>
                {isOpenPrompt
                  ? 'PHÒNG LUYỆN NÓI STUDIO • ĐỀ MỞ / ỨNG BIẾN'
                  : 'PHÒNG LUYỆN NÓI STUDIO TELEPROMPTER'}
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              {activeScript?.title || scriptOverride?.title || lesson?.title || 'Bài tập luyện nói'}
              {lesson?.isLocked && (
                <span className="ml-2 text-xs font-semibold text-slate-400">· Chưa mở khóa</span>
              )}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Thời lượng: {lesson?.durationMinutes ?? 15} phút</span>
            </div>
          </div>
        </div>

        <SpeakingLevelTabs
          isOpenPrompt={isOpenPrompt}
          targetDurationSeconds={activeScript?.targetDurationSeconds}
          selectedLevel={teleprompter.selectedLevel}
          onSelectLevel={(level) => {
            teleprompter.setSelectedLevel(level);
            teleprompter.handleResetScroll();
          }}
        />
      </div>

      <SpeakingRubricGuideSection
        activeScript={activeScript}
        rubricCriteria={flow.rubricCriteria}
        isRubricExpanded={isRubricExpanded}
        onToggleRubricExpanded={() => setIsRubricExpanded((prev) => !prev)}
        isGuideExpanded={isGuideExpanded}
        onToggleGuideExpanded={() => setIsGuideExpanded((prev) => !prev)}
        instructorSampleAudioRef={instructorSampleAudioRef}
      />

      {errorMsg && (
        <div className="mx-5 md:mx-8 mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 hover:bg-rose-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {submission && (
        <InstructorGradingFeedback submission={submission} activeScript={activeScript} />
      )}

      {/* Main Studio & Submission Area */}
      <div className="p-4 md:p-8 flex-1 flex flex-col space-y-3">
        <div
          ref={teleprompter.teleprompterWrapperRef}
          className={`rounded-3xl border border-slate-300/80 bg-slate-900 text-white shadow-2xl flex flex-col overflow-hidden transition-all relative ${
            teleprompter.isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[540px] md:h-[620px]'
          }`}
        >
          {media.countdown !== null && (
            <div className="absolute inset-0 z-40 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center animate-fadeIn">
              <div className="relative flex items-center justify-center">
                <div className="w-28 h-28 rounded-full border-4 border-rose-500/30 border-t-rose-500 animate-spin" />
                <span className="absolute text-6xl font-black text-white font-mono animate-pulse">
                  {media.countdown}
                </span>
              </div>
              <p className="mt-4 text-sm font-bold text-slate-200">
                Chuẩn bị lấy hơi... Kịch bản và thu âm sẽ tự động bắt đầu!
              </p>
              <button
                type="button"
                onClick={media.handleSkipCountdown}
                className="mt-3 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 hover:text-white border border-slate-700 font-semibold cursor-pointer transition-all"
              >
                Bỏ qua đếm ngược & Thu ngay
              </button>
            </div>
          )}

          <TeleprompterReader
            isOpenPrompt={isOpenPrompt}
            activeScript={activeScript}
            isLoadingScript={isLoadingScript}
            isRecording={media.isRecording}
            isPlaying={teleprompter.isPlaying}
            onTogglePlaying={() =>
              teleprompter.setIsPlaying((p) => {
                if (!p) setIsRubricExpanded(false);
                return !p;
              })
            }
            onResetScroll={teleprompter.handleResetScroll}
            scrollSpeed={teleprompter.scrollSpeed}
            onScrollSpeedChange={teleprompter.setScrollSpeed}
            fontSize={teleprompter.fontSize}
            onToggleFontSize={() =>
              teleprompter.setFontSize((s) => (s === 'normal' ? 'large' : 'normal'))
            }
            isFullscreen={teleprompter.isFullscreen}
            onToggleFullscreen={teleprompter.toggleFullscreen}
            teleprompterRef={teleprompter.teleprompterRef}
            teleprompterItems={teleprompter.teleprompterItems}
            activeParaIndex={teleprompter.activeParaIndex}
            isPausedByTag={teleprompter.isPausedByTag}
            activePauseCountdown={teleprompter.activePauseCountdown}
            activePauseId={teleprompter.activePauseId}
            focusPaddingTop={teleprompter.focusPaddingTop}
            onViewportScroll={teleprompter.handleViewportScroll}
            studentDraftNote={flow.studentDraftNote}
            onStudentDraftNoteChange={flow.setStudentDraftNote}
            draftSavedText={flow.draftSavedText}
            onInsertTemplate={flow.handleInsertTemplate}
            onClearDraft={flow.handleClearDraft}
          />

          <SpeakingRecordingBar
            activeMediaFormat={media.activeMediaFormat}
            submissionMode={media.submissionMode}
            isRecording={media.isRecording}
            countdown={media.countdown}
            audioBlob={media.audioBlob}
            audioUrl={media.audioUrl}
            uploadedFile={media.uploadedFile}
            uploadedAudioUrl={media.uploadedAudioUrl}
            uploadedVideoFile={media.uploadedVideoFile}
            videoPracticeStatus={media.videoPracticeStatus}
            recordingTime={media.recordingTime}
            autoScrollOnRecord={autoScrollOnRecord}
            setAutoScrollOnRecord={setAutoScrollOnRecord}
            audioDevices={media.audioDevices}
            selectedDeviceId={media.selectedDeviceId}
            setSelectedDeviceId={media.setSelectedDeviceId}
            bgMusic={media.bgMusic}
            fileInputRef={media.fileInputRef}
            onFileSelect={media.handleFileSelect}
            onResetUploadedFile={media.handleResetUploadedFile}
            onStartRecording={media.handleStartRecording}
            onStopRecording={media.handleStopRecording}
            onResetRecording={media.handleResetRecording}
            onStartVideoPractice={media.handleStartVideoPractice}
            onPauseVideoPractice={media.handlePauseVideoPractice}
            onResumeVideoPractice={media.handleResumeVideoPractice}
            onResetVideoPractice={media.handleResetVideoPractice}
            isPreparingAI={flow.isPreparingAI}
            onGoToAIPractice={() => void flow.handleGoToAIPractice()}
            submission={submission}
            isSubmitting={flow.isSubmitting}
            onOpenConfirmSubmit={flow.handleOpenConfirmSubmit}
          />
        </div>

        <SpeakingSubmissionPanel
          allowedSubmissionFormat={allowedSubmissionFormat}
          activeMediaFormat={media.activeMediaFormat}
          onSwitchMediaFormat={media.handleSwitchMediaFormat}
          submissionMode={media.submissionMode}
          setSubmissionMode={media.setSubmissionMode}
          learnerNote={learnerNote}
          setLearnerNote={setLearnerNote}
          uploadedVideoFile={media.uploadedVideoFile}
          uploadedVideoUrl={media.uploadedVideoUrl}
          videoInputRef={media.videoInputRef}
          onVideoFileSelect={media.handleVideoFileSelect}
          onResetVideoFile={media.handleResetVideoFile}
          isSubmitting={flow.isSubmitting}
          isPreparingAI={flow.isPreparingAI}
          hasReadySubmission={
            media.activeMediaFormat === 'Video'
              ? Boolean(media.uploadedVideoFile)
              : Boolean(media.audioBlob || media.uploadedFile)
          }
          onOpenConfirmSubmit={flow.handleOpenConfirmSubmit}
          onGoToAIPractice={() => void flow.handleGoToAIPractice()}
        />

        <SpeakingConfirmModals
          isConfirmModalOpen={flow.isConfirmModalOpen}
          onCloseConfirmModal={() => flow.setIsConfirmModalOpen(false)}
          onConfirmSubmit={() => void flow.handleConfirmSubmit()}
          isSubmitting={flow.isSubmitting}
          submission={submission}
          activeMediaFormat={media.activeMediaFormat}
          submissionMode={media.submissionMode}
          uploadedVideoFile={media.uploadedVideoFile}
          uploadedFile={media.uploadedFile}
          recordingTime={media.recordingTime}
          cueCardModal={flow.cueCardModal}
          onCloseCueCardModal={() => flow.setCueCardModal(null)}
          onExecuteInsertTemplate={flow.executeInsertTemplate}
          onExecuteClearDraft={flow.executeClearDraft}
        />

        <Toast toast={flow.toastMessage} onClose={() => flow.setToastMessage(null)} />
      </div>
    </div>
  );
};
