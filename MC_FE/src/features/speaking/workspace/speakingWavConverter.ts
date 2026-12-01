const TARGET_SAMPLE_RATE = 16000;
const CHANNEL_COUNT = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SAMPLE = BITS_PER_SAMPLE / 8;
const WAV_HEADER_SIZE = 44;

export const MAX_AI_PRACTICE_AUDIO_SIZE = 20 * 1024 * 1024;
export const MAX_AI_PRACTICE_VIDEO_SIZE = 150 * 1024 * 1024;

function writeAsciiString(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i++) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

function encodePcm16Wav(samples: Float32Array): ArrayBuffer {
  const dataSize = samples.length * BYTES_PER_SAMPLE;
  const buffer = new ArrayBuffer(WAV_HEADER_SIZE + dataSize);
  const view = new DataView(buffer);

  writeAsciiString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAsciiString(view, 8, 'WAVE');

  writeAsciiString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, CHANNEL_COUNT, true);
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * CHANNEL_COUNT * BYTES_PER_SAMPLE, true);
  view.setUint16(32, CHANNEL_COUNT * BYTES_PER_SAMPLE, true);
  view.setUint16(34, BITS_PER_SAMPLE, true);

  writeAsciiString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Number.isFinite(samples[i]) ? Math.max(-1, Math.min(1, samples[i])) : 0;
    const pcm = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(WAV_HEADER_SIZE + i * BYTES_PER_SAMPLE, pcm, true);
  }

  return buffer;
}

function mixToMonoBuffer(context: BaseAudioContext, input: AudioBuffer): AudioBuffer {
  const mono = context.createBuffer(CHANNEL_COUNT, input.length, input.sampleRate);
  const output = mono.getChannelData(0);

  for (let channel = 0; channel < input.numberOfChannels; channel++) {
    const source = input.getChannelData(channel);
    for (let i = 0; i < input.length; i++) {
      output[i] += source[i] / input.numberOfChannels;
    }
  }

  return mono;
}

export function isWavOrFlacFile(file: File): boolean {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (extension === 'wav' || extension === 'flac') {
    return true;
  }

  const mime = file.type.toLowerCase();
  return mime === 'audio/wav' || mime === 'audio/x-wav' || mime === 'audio/flac';
}

export function isVideoMediaBlob(media: Blob): boolean {
  if (media.type.startsWith('video/')) {
    return true;
  }

  if (media instanceof File) {
    const extension = media.name.split('.').pop()?.toLowerCase() ?? '';
    return extension === 'mp4' || extension === 'mov' || extension === 'webm';
  }

  return false;
}

/**
 * Converts recorded audio, uploaded MP3/audio, or uploaded video (MP4/MOV/WebM)
 * into a mono 16 kHz PCM .wav File compatible with AIPracticePage.
 */
export async function convertMediaToWav16k(
  media: Blob,
  outputFileName = 'ai-practice.wav'
): Promise<File> {
  if (!media || media.size === 0) {
    throw new Error('Dữ liệu âm thanh/video không được để trống.');
  }

  if (isVideoMediaBlob(media) && media.size > MAX_AI_PRACTICE_VIDEO_SIZE) {
    throw new Error('File video vượt quá giới hạn 150 MB.');
  }

  const AudioContextClass = window.AudioContext;
  if (!AudioContextClass) {
    throw new Error('Trình duyệt không hỗ trợ xử lý âm thanh.');
  }

  const audioContext = new AudioContextClass();

  try {
    const arrayBuffer = await media.arrayBuffer();
    const decoded = await audioContext.decodeAudioData(arrayBuffer);

    if (decoded.length === 0 || decoded.duration <= 0) {
      throw new Error('Không thể đọc dữ liệu âm thanh từ tệp đã chọn.');
    }

    const targetLength = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
    const offlineContext = new OfflineAudioContext(
      CHANNEL_COUNT,
      targetLength,
      TARGET_SAMPLE_RATE
    );

    const monoBuffer = mixToMonoBuffer(offlineContext, decoded);
    const source = offlineContext.createBufferSource();
    source.buffer = monoBuffer;
    source.connect(offlineContext.destination);
    source.start(0);

    const rendered = await offlineContext.startRendering();
    const wavBuffer = encodePcm16Wav(rendered.getChannelData(0));

    const wavFile = new File([wavBuffer], outputFileName, {
      type: 'audio/wav',
      lastModified: Date.now(),
    });

    if (wavFile.size > MAX_AI_PRACTICE_AUDIO_SIZE) {
      throw new Error('File âm thanh sau chuyển đổi vượt quá giới hạn 20 MB.');
    }

    return wavFile;
  } finally {
    await audioContext.close().catch(() => undefined);
  }
}
