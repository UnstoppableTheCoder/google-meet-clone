interface SpeakingDetectorOptions {
  startThreshold?: number;
  stopThreshold?: number;
  silenceDelay?: number;
  speakingDelay?: number;
}

export function detectSpeaking(
  stream: MediaStream,
  onSpeakingChange: (isSpeaking: boolean) => void,
  options: SpeakingDetectorOptions = {},
) {
  const {
    startThreshold = 0.035,
    stopThreshold = 0.02,
    silenceDelay = 700,
    speakingDelay = 100,
  } = options;

  const audioTrack = stream.getAudioTracks()[0];

  if (!audioTrack) return () => {};

  const audioContext = new AudioContext();
  const source = audioContext.createMediaStreamSource(stream);
  const analyser = audioContext.createAnalyser();

  analyser.fftSize = 512;
  source.connect(analyser);

  const dataArray = new Uint8Array(analyser.fftSize);

  let isSpeaking = false;
  let animationId = 0;

  let silenceTimer: ReturnType<typeof setTimeout> | undefined;
  let speakingTimer: ReturnType<typeof setTimeout> | undefined;

  function analyse() {
    if (audioTrack?.readyState === "ended") return;

    analyser.getByteTimeDomainData(dataArray);

    let sum = 0;

    for (const value of dataArray) {
      const normalized = (value - 128) / 128;
      sum += normalized * normalized;
    }

    const rms = Math.sqrt(sum / dataArray.length);

    if (!isSpeaking && rms > startThreshold) {
      clearTimeout(silenceTimer);
      silenceTimer = undefined;

      if (speakingTimer === undefined) {
        speakingTimer = setTimeout(() => {
          isSpeaking = true;
          speakingTimer = undefined;

          onSpeakingChange(true);
        }, speakingDelay);
      }
    } else if (isSpeaking && rms < stopThreshold) {
      if (silenceTimer === undefined) {
        silenceTimer = setTimeout(() => {
          isSpeaking = false;
          silenceTimer = undefined;

          onSpeakingChange(false);
        }, silenceDelay);
      }
    } else {
      // Cancel pending speaking detection if audio drops
      if (!isSpeaking && speakingTimer !== undefined) {
        clearTimeout(speakingTimer);
        speakingTimer = undefined;
      }

      // Cancel pending silence detection if audio rises
      if (isSpeaking && silenceTimer !== undefined) {
        clearTimeout(silenceTimer);
        silenceTimer = undefined;
      }
    }

    animationId = requestAnimationFrame(analyse);
  }

  void audioContext.resume();

  analyse();

  return () => {
    cancelAnimationFrame(animationId);

    clearTimeout(silenceTimer);
    clearTimeout(speakingTimer);

    source.disconnect();
    analyser.disconnect();

    if (audioContext.state !== "closed") {
      void audioContext.close();
    }
  };
}
