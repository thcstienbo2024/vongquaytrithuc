export const playSound = (type: 'spin' | 'win' | 'lose' | 'click') => {
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  if (type === 'spin') {
    // Mechanical "clack" sound using noise and filter
    const bufferSize = audioCtx.sampleRate * 0.04;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, audioCtx.currentTime);
    filter.Q.setValueAtTime(12, audioCtx.currentTime);
    
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.5, audioCtx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
    
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    
    // Low thump for body (the "clack" impact)
    const thump = audioCtx.createOscillator();
    const thumpGain = audioCtx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(200, audioCtx.currentTime);
    thump.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.03);
    thumpGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
    thump.connect(thumpGain);
    thumpGain.connect(audioCtx.destination);
    
    // High resonant "ping" (the wooden resonance)
    const ping = audioCtx.createOscillator();
    const pingGain = audioCtx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1800, audioCtx.currentTime);
    pingGain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    pingGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.02);
    ping.connect(pingGain);
    pingGain.connect(audioCtx.destination);

    noise.start();
    thump.start();
    ping.start();
    thump.stop(audioCtx.currentTime + 0.03);
    ping.stop(audioCtx.currentTime + 0.02);
    return;
  } else if (type === 'click') {
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.05);
  } else if (type === 'win') {
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
    oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.4);
  } else if (type === 'lose') {
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(220, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.3);
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.3);
  }
};
