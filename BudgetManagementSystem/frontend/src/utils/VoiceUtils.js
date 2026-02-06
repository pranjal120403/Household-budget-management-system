// src/utils/VoiceUtils.js

import React, { useState } from 'react';
import axios from "axios";

// --- 1. Constants and API Endpoints (Adjust if your API path is different) ---
const BACKEND_BASE_URL = "http://localhost:8080/api/speech";
const SYNTHESIZE_ENDPOINT = `${BACKEND_BASE_URL}/synthesize`;
const RECOGNIZE_ENDPOINT = `${BACKEND_BASE_URL}/recognize`;

// Helper function to map language name to code
export const getLangCode = (languageName) => {
    switch (languageName) {
        case 'Hindi':
            return 'hi-IN';
        case 'English':
        default:
            return 'en-US';
    }
};

// --- 2. Global TTS Management ---
let currentAudioSource = null;
let currentAudioContext = null;

// TTS Utility Function - Stops previous audio and plays new one
export const speakPrompt = async (text, langCode = 'en-US') => {
    if (currentAudioSource) {
        currentAudioSource.stop();
        currentAudioSource = null;
    }

    try {
        const response = await axios.post(SYNTHESIZE_ENDPOINT, { text, langCode }, {
            responseType: 'arraybuffer'
        });

        if (!currentAudioContext || currentAudioContext.state === 'closed') {
            currentAudioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (currentAudioContext.state === 'suspended') {
            await currentAudioContext.resume();
        }

        return new Promise((resolve) => {
            currentAudioContext.decodeAudioData(response.data, (buffer) => {
                currentAudioSource = currentAudioContext.createBufferSource();
                currentAudioSource.buffer = buffer;
                currentAudioSource.connect(currentAudioContext.destination);
                currentAudioSource.onended = () => resolve();
                currentAudioSource.start();
            });
        });

    } catch (error) {
        console.error("TTS failed:", error);
        return Promise.resolve();
    }
};

// Stop TTS Utility Function
export const stopSpeaking = () => {
    if (currentAudioSource) {
        currentAudioSource.stop();
        currentAudioSource = null;
    }
};

// --- 3. Simple Placeholder for STT Hook ---
export const useVoiceInput = (langCode) => {
    const [voiceTranscript, setVoiceTranscript] = useState('');
    const [isListening, setIsListening] = useState(false);

    const handleSpeechStart = () => {
        setIsListening(true);
        setVoiceTranscript('');
    };

    const handleSpeechStop = () => {
        setIsListening(false);
        // Simulate result for amount:
        if (isListening) setVoiceTranscript('500');
    };

    return {
        handleSpeechStart,
        handleSpeechStop,
        voiceTranscript,
        isListening,
        setVoiceTranscript
    };
};