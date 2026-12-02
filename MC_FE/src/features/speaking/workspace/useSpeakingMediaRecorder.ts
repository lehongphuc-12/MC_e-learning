import { useCallback, useEffect, useRef, useState } from 'react';
import type { BackgroundMusicDto, SpeakingSubmissionFormat } from '../../courses/types/speakingTypes';
import { useBackgroundMusic } from '../music/useBackgroundMusic';
import { speakingDraftStore } from './speakingDraftStore';

interface UseSpeakingMediaRecorderOptions {
  lessonId?: number;
  scriptId?: number;
  defaultBackgroundMusicId?: number | null;
  fallbackBackgroundMusic?: BackgroundMusicDto | null;
  allowedSubmissionFormat: SpeakingSubmissionFormat;
  currentDraftKey: string | null;
  autoScrollOnRecord: boolean;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  learnerNote: string;
  setLearnerNote: (note: string) => void;
  setErrorMsg: (msg: string | null) => void;
  onCollapsePanels?: () => void;
  instructorSampleAudioRef: React.RefObject<HTMLAudioElement | null>;
  teleprompterRef: React.RefObject<HTMLDivElement | null>;
}

export const formatRecordingTime = (secs: number): string => {
  const mins = Math.floor(secs / 60);
  const remainder = secs % 60;
  return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
};

export const useSpeakingMediaRecorder = ({
  lessonId,
  scriptId,
  defaultBackgroundMusicId,
  fallbackBackgroundMusic,
  allowedSubmissionFormat,
  currentDraftKey,
  autoScrollOnRecord,
  isPlaying,
  setIsPlaying,
  learnerNote,
  setLearnerNote,
  setErrorMsg,
  onCollapsePanels,
  instructorSampleAudioRef,
  teleprompterRef,
}: UseSpeakingMediaRecorderOptions) => {
  const bgMusic = useBackgroundMusic({
    scriptId,
    lessonId,
    defaultMusicId: defaultBackgroundMusicId,
    fallbackMusic: fallbackBackgroundMusic,
  });

  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingTime, setRecordingTime] = useState<number>(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const [submissionMode, setSubmissionMode] = useState<'MIC' | 'UPLOAD'>('MIC');
  const [activeMediaFormat, setActiveMediaFormat] = useState<'Audio' | 'Video'>('Audio');
  const [videoPracticeStatus, setVideoPracticeStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadedVideoFile, setUploadedVideoFile] = useState<File | null>(null);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const latestUrlsRef = useRef<{
    audioUrl: string | null;
    uploadedAudioUrl: string | null;
    uploadedVideoUrl: string | null;
  }>({ audioUrl: null, uploadedAudioUrl: null, uploadedVideoUrl: null });
  latestUrlsRef.current = { audioUrl, uploadedAudioUrl, uploadedVideoUrl };

  useEffect(() => {
    return () => {
      const { audioUrl: a, uploadedAudioUrl: ua, uploadedVideoUrl: uv } = latestUrlsRef.current;
      if (a) URL.revokeObjectURL(a);
      if (ua) URL.revokeObjectURL(ua);
      if (uv) URL.revokeObjectURL(uv);
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (allowedSubmissionFormat === 'Video') {
      setActiveMediaFormat('Video');
      setSubmissionMode('UPLOAD');
    } else if (allowedSubmissionFormat === 'Audio') {
      setActiveMediaFormat('Audio');
    }
  }, [allowedSubmissionFormat]);

  const loadAudioDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      let devices = await navigator.mediaDevices.enumerateDevices();
      let audioInputs = devices.filter((d) => d.kind === 'audioinput');

      if (audioInputs.length > 0 && audioInputs.some((d) => !d.label)) {
        try {
          const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          tempStream.getTracks().forEach((track) => track.stop());
          devices = await navigator.mediaDevices.enumerateDevices();
          audioInputs = devices.filter((d) => d.kind === 'audioinput');
        } catch {
          // Ignore permission denial during enumeration
        }
      }

      setAudioDevices(audioInputs);
      if (audioInputs.length > 0) {
        setSelectedDeviceId((prev) => prev || audioInputs[0].deviceId);
      }
    } catch (err) {
      console.error('Error enumerating audio devices:', err);
    }
  }, []);

  useEffect(() => {
    if (allowedSubmissionFormat === 'Video' || activeMediaFormat === 'Video') return;
    void loadAudioDevices();
    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', loadAudioDevices);
      return () => {
        navigator.mediaDevices.removeEventListener('devicechange', loadAudioDevices);
      };
    }
  }, [allowedSubmissionFormat, activeMediaFormat, loadAudioDevices]);

  const clearMediaUrlsAndState = useCallback(() => {
    setIsRecording(false);
    bgMusic.pause();
    setRecordingTime(0);
    setAudioBlob(null);
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setUploadedFile(null);
    setUploadedAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setUploadedVideoFile(null);
    setUploadedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setVideoPracticeStatus('idle');
  }, [bgMusic]);

  const restoreFromDraft = useCallback(
    (restoreKey: string | null) => {
      const savedDraft = restoreKey ? speakingDraftStore.get(restoreKey) : undefined;
      if (!savedDraft) return;
      setSubmissionMode(savedDraft.submissionMode);
      setActiveMediaFormat(savedDraft.activeMediaFormat);
      setLearnerNote(savedDraft.note || '');
      setRecordingTime(savedDraft.duration || 0);
      if (savedDraft.audioBlob) {
        setAudioBlob(savedDraft.audioBlob);
        setAudioUrl(URL.createObjectURL(savedDraft.audioBlob));
      }
      if (savedDraft.uploadedFile) {
        setUploadedFile(savedDraft.uploadedFile);
        setUploadedAudioUrl(URL.createObjectURL(savedDraft.uploadedFile));
      }
      if (savedDraft.videoFile) {
        setUploadedVideoFile(savedDraft.videoFile);
        setUploadedVideoUrl(URL.createObjectURL(savedDraft.videoFile));
      }
    },
    [setLearnerNote]
  );

  const saveCurrentDraft = useCallback(() => {
    if (!currentDraftKey) return;
    speakingDraftStore.set(currentDraftKey, {
      audioBlob,
      uploadedFile,
      videoFile: uploadedVideoFile,
      submissionMode,
      activeMediaFormat,
      note: learnerNote,
      duration: recordingTime,
    });
  }, [
    currentDraftKey,
    audioBlob,
    uploadedFile,
    uploadedVideoFile,
    submissionMode,
    activeMediaFormat,
    learnerNote,
    recordingTime,
  ]);

  const executeActualStartRecording = useCallback(async () => {
    setErrorMsg(null);
    const recordingLessonId = lessonId ?? scriptId;
    if (recordingLessonId == null) {
      setErrorMsg('Không tìm thấy bài học hoặc kịch bản để ghi âm.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const preferredMimeTypes = [
        'audio/webm;codecs=opus',
        'video/webm;codecs=opus',
        'audio/webm',
        'video/webm',
      ];
      const selectedMime = preferredMimeTypes.find(
        (t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
      );
      const mediaRecorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const file = new File(
          audioChunksRef.current,
          `speaking_${recordingLessonId}_${Date.now()}.webm`,
          { type: 'video/webm' }
        );
        const url = URL.createObjectURL(file);
        setAudioBlob(file);
        setAudioUrl(url);
        if (currentDraftKey) {
          speakingDraftStore.set(currentDraftKey, {
            audioBlob: file,
            uploadedFile,
            videoFile: uploadedVideoFile,
            submissionMode: 'MIC',
            activeMediaFormat: 'Audio',
            note: learnerNote,
            duration: recordingTime,
          });
        }
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      onCollapsePanels?.();
      if (instructorSampleAudioRef.current) instructorSampleAudioRef.current.pause();
      setRecordingTime(0);

      if (bgMusic.selectedMusicId) void bgMusic.play();
      if (autoScrollOnRecord && !isPlaying) setIsPlaying(true);

      if (recTimerRef.current) clearInterval(recTimerRef.current);
      recTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error opening microphone:', err);
      setErrorMsg('Không thể truy cập Micrô! Vui lòng cấp quyền sử dụng micrô trên trình duyệt.');
    }
  }, [
    lessonId,
    scriptId,
    selectedDeviceId,
    currentDraftKey,
    uploadedFile,
    uploadedVideoFile,
    learnerNote,
    recordingTime,
    bgMusic,
    autoScrollOnRecord,
    isPlaying,
    setIsPlaying,
    setErrorMsg,
    onCollapsePanels,
    instructorSampleAudioRef,
  ]);

  const handleStartRecording = () => {
    if (isRecording || countdown !== null) return;
    setErrorMsg(null);
    if (instructorSampleAudioRef.current) instructorSampleAudioRef.current.pause();

    setCountdown(3);
    let current = 3;
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      current -= 1;
      if (current <= 0) {
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        setCountdown(null);
        void executeActualStartRecording();
      } else {
        setCountdown(current);
      }
    }, 1000);
  };

  const handleSkipCountdown = () => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    setCountdown(null);
    void executeActualStartRecording();
  };

  const handleStopRecording = () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      setCountdown(null);
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      bgMusic.pause();
      if (autoScrollOnRecord) setIsPlaying(false);
      if (recTimerRef.current) {
        clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
    }
  };

  const handleResetRecording = () => {
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setRecordingTime(0);
    if (currentDraftKey) {
      if (!uploadedFile && !uploadedVideoFile) {
        speakingDraftStore.delete(currentDraftKey);
      } else {
        speakingDraftStore.set(currentDraftKey, {
          audioBlob: null,
          uploadedFile,
          videoFile: uploadedVideoFile,
          submissionMode,
          activeMediaFormat,
          note: learnerNote,
          duration: 0,
        });
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExtensions = ['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.aac'];
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!allowedExtensions.includes(ext) && !file.type.startsWith('audio/')) {
      setErrorMsg('Vui lòng chọn file âm thanh hợp lệ (.mp3, .wav, .m4a, .ogg, .webm, .aac)');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setErrorMsg('Dung lượng file vượt quá 50MB.');
      return;
    }

    setErrorMsg(null);
    if (uploadedAudioUrl) URL.revokeObjectURL(uploadedAudioUrl);
    setUploadedFile(file);
    setUploadedAudioUrl(URL.createObjectURL(file));
    if (currentDraftKey) {
      speakingDraftStore.set(currentDraftKey, {
        audioBlob,
        uploadedFile: file,
        videoFile: uploadedVideoFile,
        submissionMode: 'UPLOAD',
        activeMediaFormat: 'Audio',
        note: learnerNote,
        duration: recordingTime,
      });
    }
  };

  const handleResetUploadedFile = () => {
    setUploadedFile(null);
    if (uploadedAudioUrl) {
      URL.revokeObjectURL(uploadedAudioUrl);
      setUploadedAudioUrl(null);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (currentDraftKey) {
      if (!audioBlob && !uploadedVideoFile) {
        speakingDraftStore.delete(currentDraftKey);
      } else {
        speakingDraftStore.set(currentDraftKey, {
          audioBlob,
          uploadedFile: null,
          videoFile: uploadedVideoFile,
          submissionMode,
          activeMediaFormat,
          note: learnerNote,
          duration: recordingTime,
        });
      }
    }
  };

  const handleVideoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExtensions = ['.mp4', '.mov', '.webm'];
    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? file.name.substring(dotIdx).toLowerCase() : '';
    const isAllowedMime =
      file.type === 'video/mp4' || file.type === 'video/quicktime' || file.type === 'video/webm';

    if (!allowedExtensions.includes(ext) && !isAllowedMime) {
      setErrorMsg('Vui lòng chọn file video hợp lệ (.mp4, .mov, .webm).');
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      setErrorMsg('Dung lượng file video vượt quá 150MB. Vui lòng chọn file nhỏ hơn.');
      return;
    }

    setErrorMsg(null);
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    setUploadedVideoFile(file);
    setUploadedVideoUrl(URL.createObjectURL(file));
    if (currentDraftKey) {
      speakingDraftStore.set(currentDraftKey, {
        audioBlob,
        uploadedFile,
        videoFile: file,
        submissionMode,
        activeMediaFormat: 'Video',
        note: learnerNote,
        duration: recordingTime,
      });
    }
  };

  const handleResetVideoFile = () => {
    setUploadedVideoFile(null);
    if (uploadedVideoUrl) {
      URL.revokeObjectURL(uploadedVideoUrl);
      setUploadedVideoUrl(null);
    }
    if (videoInputRef.current) videoInputRef.current.value = '';
    if (currentDraftKey) {
      if (!audioBlob && !uploadedFile) {
        speakingDraftStore.delete(currentDraftKey);
      } else {
        speakingDraftStore.set(currentDraftKey, {
          audioBlob,
          uploadedFile,
          videoFile: null,
          submissionMode,
          activeMediaFormat,
          note: learnerNote,
          duration: recordingTime,
        });
      }
    }
  };

  const handleStartVideoPractice = () => {
    setErrorMsg(null);
    if (instructorSampleAudioRef.current) instructorSampleAudioRef.current.pause();
    onCollapsePanels?.();
    setRecordingTime(0);
    setVideoPracticeStatus('running');
    if (bgMusic.selectedMusicId) void bgMusic.play();
    if (autoScrollOnRecord) setIsPlaying(true);
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    recTimerRef.current = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);
  };

  const handlePauseVideoPractice = () => {
    setVideoPracticeStatus('paused');
    setIsPlaying(false);
    bgMusic.pause();
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
  };

  const handleResumeVideoPractice = () => {
    setVideoPracticeStatus('running');
    if (bgMusic.selectedMusicId) void bgMusic.play();
    if (autoScrollOnRecord) setIsPlaying(true);
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    recTimerRef.current = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);
  };

  const handleResetVideoPractice = () => {
    setVideoPracticeStatus('idle');
    setIsPlaying(false);
    bgMusic.pause();
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setRecordingTime(0);
    if (teleprompterRef.current) teleprompterRef.current.scrollTop = 0;
  };

  const handleSwitchMediaFormat = (format: 'Audio' | 'Video') => {
    if (format === activeMediaFormat) return;
    if (isRecording) handleStopRecording();
    if (videoPracticeStatus !== 'idle') handleResetVideoPractice();
    setErrorMsg(null);
    setActiveMediaFormat(format);
  };

  return {
    bgMusic,
    countdown,
    isRecording,
    recordingTime,
    audioBlob,
    audioUrl,
    submissionMode,
    setSubmissionMode,
    activeMediaFormat,
    videoPracticeStatus,
    audioDevices,
    selectedDeviceId,
    setSelectedDeviceId,
    uploadedFile,
    uploadedAudioUrl,
    fileInputRef,
    uploadedVideoFile,
    uploadedVideoUrl,
    videoInputRef,
    handleStartRecording,
    handleSkipCountdown,
    handleStopRecording,
    handleResetRecording,
    handleFileSelect,
    handleResetUploadedFile,
    handleVideoFileSelect,
    handleResetVideoFile,
    handleStartVideoPractice,
    handlePauseVideoPractice,
    handleResumeVideoPractice,
    handleResetVideoPractice,
    handleSwitchMediaFormat,
    clearMediaUrlsAndState,
    restoreFromDraft,
    saveCurrentDraft,
  };
};
