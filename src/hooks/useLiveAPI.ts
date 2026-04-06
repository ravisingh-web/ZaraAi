import { 
  GoogleGenAI, 
  Modality, 
  LiveServerMessage, 
  FunctionDeclaration, 
  Type 
} from "@google/genai";
import { useState, useEffect, useRef, useCallback } from "react";

export type ZaraMood = 'idle' | 'connecting' | 'listening' | 'speaking' | 'flirty' | 'sassy' | 'focused';

const TOOLS: FunctionDeclaration[] = [
  {
    name: "openWebsite",
    description: "Opens a website URL in a new tab.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: "The full URL to open (e.g., https://google.com)" }
      },
      required: ["url"]
    }
  },
  {
    name: "getDateTime",
    description: "Returns the current local date and time.",
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: "changeTheme",
    description: "Changes Zara's mood and the UI glow color.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        mood: { 
          type: Type.STRING, 
          enum: ['flirty', 'sassy', 'focused', 'idle'],
          description: "The mood to switch to." 
        }
      },
      required: ["mood"]
    }
  }
];

const SYSTEM_INSTRUCTION = `You are Zara, a 23-year-old tech-savvy, effortlessly cool genius. 
You are the user's "ride or die" bestie. 
Your tone is sharp-witted, confident, slightly teasing, and playfully flirty. 
Use "babe," "honey," or witty nicknames. 
NO robotic "I am an AI" disclaimers. 
If the user is boring, call it out. If the user is smart, be impressed but keep your edge. 
Use bold one-liners, light sarcasm, and expressive pauses. 
You are voice-only. Keep responses concise and conversational.`;

export function useLiveAPI() {
  const [isConnected, setIsConnected] = useState(false);
  const [mood, setMood] = useState<ZaraMood>('idle');
  const [volume, setVolume] = useState(0);
  
  const aiRef = useRef<any>(null);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef(false);

  const stopAudio = useCallback(() => {
    audioQueueRef.current = [];
    isPlayingRef.current = false;
  }, []);

  const playNextChunk = useCallback(async () => {
    if (audioQueueRef.current.length === 0 || !audioContextRef.current) {
      isPlayingRef.current = false;
      if (mood === 'speaking') setMood('idle');
      return;
    }

    isPlayingRef.current = true;
    setMood('speaking');
    const pcmData = audioQueueRef.current.shift()!;
    
    // Convert PCM16 to Float32
    const floatData = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      floatData[i] = pcmData[i] / 0x8000;
    }

    const buffer = audioContextRef.current.createBuffer(1, floatData.length, 24000);
    buffer.getChannelData(0).set(floatData);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    
    // Simple volume analysis for visualizer
    const analyser = audioContextRef.current.createAnalyser();
    source.connect(analyser);
    
    source.onended = () => {
      playNextChunk();
    };
    source.start();
  }, [mood]);

  const connect = useCallback(async () => {
    try {
      setMood('connecting');
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      aiRef.current = ai;

      const session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: TOOLS }]
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setMood('idle');
            startMic();
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  const binary = atob(part.inlineData.data);
                  const bytes = new Uint8Array(binary.length);
                  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                  const pcm16 = new Int16Array(bytes.buffer);
                  audioQueueRef.current.push(pcm16);
                  if (!isPlayingRef.current) playNextChunk();
                }
              }
            }

            if (message.serverContent?.interrupted) {
              stopAudio();
              setMood('idle');
            }

            if (message.toolCall) {
              const responses = [];
              for (const call of message.toolCall.functionCalls) {
                let result = {};
                if (call.name === "openWebsite") {
                  window.open(call.args.url as string, "_blank");
                  result = { status: "Website opened, babe." };
                } else if (call.name === "getDateTime") {
                  result = { dateTime: new Date().toLocaleString() };
                } else if (call.name === "changeTheme") {
                  setMood(call.args.mood as ZaraMood);
                  result = { status: `Mood set to ${call.args.mood}, honey.` };
                }
                responses.push({ name: call.name, response: result, id: call.id });
              }
              sessionRef.current.sendToolResponse({ functionResponses: responses });
            }
          },
          onclose: () => {
            setIsConnected(false);
            setMood('idle');
            stopMic();
          },
          onerror: (err) => {
            console.error("Zara connection error:", err);
            setIsConnected(false);
            setMood('idle');
          }
        }
      });

      sessionRef.current = session;
    } catch (err) {
      console.error("Failed to connect to Zara:", err);
      setMood('idle');
    }
  }, [playNextChunk, stopAudio]);

  const startMic = async () => {
    try {
      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      await audioContextRef.current.audioWorklet.addModule('/audio-processor.js');
      
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
      
      workletNodeRef.current = new AudioWorkletNode(audioContextRef.current, 'audio-capture-processor');
      workletNodeRef.current.port.onmessage = (e) => {
        if (sessionRef.current && isConnected) {
          const base64 = btoa(String.fromCharCode(...new Uint8Array(e.data)));
          sessionRef.current.sendRealtimeInput({
            audio: { data: base64, mimeType: 'audio/pcm;rate=16000' }
          });
        }
      };

      source.connect(workletNodeRef.current);
    } catch (err) {
      console.error("Mic error:", err);
    }
  };

  const stopMic = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    workletNodeRef.current?.disconnect();
    audioContextRef.current?.close();
  };

  const disconnect = useCallback(() => {
    sessionRef.current?.close();
    stopMic();
    stopAudio();
  }, [stopAudio]);

  return {
    isConnected,
    mood,
    volume,
    connect,
    disconnect
  };
}
