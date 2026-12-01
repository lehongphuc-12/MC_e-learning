import React from 'react';
import type { SpeakingSubmissionDto } from '../../courses/api/speakingApi';
import type { useBackgroundMusic } from '../../courses/hooks/useBackgroundMusic';
import { TeleprompterControls } from './TeleprompterControls';
import { formatRecordingTime } from './useSpeakingMediaRecorder';

interface SpeakingRecordingBarProps {
  activeMediaFormat: 'Audio' | 'Video';
  submissionMode: 'MIC' | 'UPLOAD';
  isRecording: boolean;
  countdown: number | null;
  audioBlob: Blob | null;
  audioUrl: string | null;
  uploadedFile: File | null;
  uploadedAudioUrl: string | null;
  uploadedVideoFile: File | null;
  videoPracticeStatus: 'idle' | 'running' | 'paused';
  recordingTime: number;
  autoScrollOnRecord: boolean;
  setAutoScrollOnRecord: (val: boolean) => void;
  audioDevices: MediaDeviceInfo[];
  selectedDeviceId: string;
  setSelectedDeviceId: (id: string) => void;
  bgMusic: ReturnType<typeof useBackgroundMusic>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetUploadedFile: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onResetRecording: () => void;
  onStartVideoPractice: () => void;
  onPauseVideoPractice: () => void;
  onResumeVideoPractice: () => void;
  onResetVideoPractice: () => void;
  isPreparingAI: boolean;
  onGoToAIPractice: () => void;
  submission: SpeakingSubmissionDto | null;
  isSubmitting: boolean;
  onOpenConfirmSubmit: () => void;
}

export const SpeakingRecordingBar: React.FC<SpeakingRecordingBarProps> = (props) => {
  return (
    <TeleprompterControls
      activeMediaFormat={props.activeMediaFormat}
      submissionMode={props.submissionMode}
      isRecording={props.isRecording}
      countdown={props.countdown}
      audioBlob={props.audioBlob}
      audioUrl={props.audioUrl}
      uploadedFile={props.uploadedFile}
      uploadedAudioUrl={props.uploadedAudioUrl}
      uploadedVideoFile={props.uploadedVideoFile}
      videoPracticeStatus={props.videoPracticeStatus}
      recordingTime={props.recordingTime}
      autoScrollOnRecord={props.autoScrollOnRecord}
      setAutoScrollOnRecord={props.setAutoScrollOnRecord}
      audioDevices={props.audioDevices}
      selectedDeviceId={props.selectedDeviceId}
      setSelectedDeviceId={props.setSelectedDeviceId}
      bgMusic={props.bgMusic}
      fileInputRef={props.fileInputRef}
      onFileSelect={props.onFileSelect}
      onResetUploadedFile={props.onResetUploadedFile}
      onStartRecording={props.onStartRecording}
      onStopRecording={props.onStopRecording}
      onResetRecording={props.onResetRecording}
      onStartVideoPractice={props.onStartVideoPractice}
      onPauseVideoPractice={props.onPauseVideoPractice}
      onResumeVideoPractice={props.onResumeVideoPractice}
      onResetVideoPractice={props.onResetVideoPractice}
      isPreparingAI={props.isPreparingAI}
      onGoToAIPractice={props.onGoToAIPractice}
      submission={props.submission}
      isSubmitting={props.isSubmitting}
      onOpenConfirmSubmit={props.onOpenConfirmSubmit}
      formatTime={formatRecordingTime}
    />
  );
};
