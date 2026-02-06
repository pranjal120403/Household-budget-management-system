import React, { useState, useRef } from "react";
import axios from "axios";
// Link is needed for the "Register Here" button at the bottom
import { useNavigate, Link } from 'react-router-dom';
import {
    FaUser, FaLock, FaMicrophone, FaStop, FaSignInAlt, FaMobileAlt
} from 'react-icons/fa';

// --- API Endpoints ---
const BACKEND_BASE_URL = "http://localhost:8080/api/speech";
const RECOGNIZE_ENDPOINT = `${BACKEND_BASE_URL}/recognize`;
const SYNTHESIZE_ENDPOINT = `${BACKEND_BASE_URL}/synthesize`;
const LOGIN_ENDPOINT = "http://localhost:8080/api/auth/login";

// --- Global TTS Management ---
let currentAudioSource = null;
let currentAudioContext = null;

// TTS Utility Function - Stops previous audio and plays new one
const speakPrompt = async (text, langCode = 'en-US') => {
    // 1. Stop any currently playing audio
    if (currentAudioSource) {
        currentAudioSource.stop();
        currentAudioSource = null;
    }

    try {
        const response = await axios.post(SYNTHESIZE_ENDPOINT, {
            text,
            langCode
        }, {
            responseType: 'arraybuffer'
        });

        // Ensure AudioContext is available and not suspended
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
                currentAudioSource.onended = resolve;
                currentAudioSource.start(0);
            });
        });

    } catch (error) {
        console.error("Text-to-Speech failed:", error);
        return Promise.resolve();
    }
};

// --- Main Component ---
// Accepts the onLogin prop from App.js to update the central auth state
function UserLogin({ onLogin }) {
    const navigate = useNavigate();

    const [form, setForm] = useState({ name: "", password: "" });
    const [listeningTo, setListeningTo] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [alert, setAlert] = useState(null);

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const audioStreamRef = useRef(null);

    // --- Helper Functions ---
    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const showAlert = (message, type) => {
        setAlert({ message, type });
        setTimeout(() => setAlert(null), 4000);
    };

    // Ensures stream and state cleanup is synchronous
    const cleanupRecording = () => {
        // Stop MediaRecorder if active
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }

        // Stop audio tracks/stream
        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
        }

        audioChunksRef.current = [];
        setIsRecording(false);
        setListeningTo(null);

        // Stop any currently speaking TTS
        if (currentAudioSource) {
            currentAudioSource.stop();
            currentAudioSource = null;
        }
    }

    const stopRecording = () => {
        cleanupRecording();
        showAlert("वॉइस इनपुट रोक दिया गया।", "info");
    };

    // --- Voice Recognition and Confirmation ---
    const sendAudioForRecognition = async (audioBlob, fieldName) => {
        if (!audioBlob) {
            cleanupRecording();
            return;
        }

        // Ensure recording is fully stopped before API call
        cleanupRecording();

        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'voice_input.webm');
            formData.append('langCode', 'en-US');
            formData.append('fieldName', fieldName);

            showAlert(`प्रोसेसिंग चल रही है...`, "info");

            const response = await axios.post(RECOGNIZE_ENDPOINT, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const recognizedText = response.data.transcript.trim();

            if (recognizedText) {
                let confirmationText = "";
                if (fieldName === 'name') {
                    setForm((prev) => ({ ...prev, name: recognizedText }));
                    confirmationText = `Name recorded: ${recognizedText}.`;
                    showAlert(`नाम दर्ज हुआ: ${recognizedText}`, "success");

                } else if (fieldName === 'password') {
                    // Password input logic: extract digits and limit to 4
                    const digits = recognizedText.replace(/\D/g, '').substring(0, 4);
                    setForm((prev) => ({ ...prev, password: digits }));
                    confirmationText = `Password recorded: ${digits.split('').join(' ')}.`;
                    showAlert(`पासवर्ड दर्ज हुआ: ${digits.split('').join(' ')}`, "success");
                }

                // SPEAK THE CONFIRMATION
                await speakPrompt(confirmationText);

            } else {
                showAlert(`आवाज पहचान नहीं पाए। कृपया दोबारा बोलिए।`, "error");
            }
        } catch (error) {
            console.error("Error sending audio for recognition:", error);
            showAlert("आवाज प्रोसेसिंग फ़ेल हो गई।", "error");
        }
    };

    // --- Start Recording with Spoken Prompt ---
    const setupAndStartRecording = async (fieldName) => {
        if (isRecording) {
            showAlert("पहले से ही रिकॉर्डिंग चल रही है।", "info");
            return;
        }

        const promptText = fieldName === 'name'
            ? "Please state your username now."
            : "Please state your four digit password now.";

        // 1. Speak the prompt (waits for TTS to finish)
        await speakPrompt(promptText);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });

            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                audioChunksRef.current = [];
                sendAudioForRecognition(audioBlob, fieldName);
            };

            setIsRecording(true);
            setListeningTo(fieldName);

            // 2. Start recording
            mediaRecorderRef.current.start();

        } catch (error) {
            console.error("Error accessing microphone:", error);
            showAlert("माइक्रोफोन एक्सेस फ़ेल हो गया।", "error");
            cleanupRecording();
        }
    };

    // --- Submission Handler with Redirection ---
    const handleLogin = async (e) => {
        e.preventDefault();

        // Stop any active recording before login attempt
        cleanupRecording();

        if (!form.name || !form.password) {
            showAlert("कृपया नाम और पासवर्ड दोनों भरें।", "error");
            return;
        }

        try {
            // Call Spring Boot login API
            const response = await axios.post(LOGIN_ENDPOINT, {
                name: form.name,
                password: form.password
            });

            const loggedInUser = response.data; // The user object from AuthController.java

            showAlert(`लॉगिन सफल!`, "success");

            // Speak Success Message (English default)
            await speakPrompt("Login successful! Redirecting to your dashboard.");

            // CRITICAL CHANGE: Pass the loggedInUser object to the global state handler
            if (onLogin) {
                onLogin(loggedInUser);
            }

            // REDIRECT TO PROTECTED DASHBOARD ROUTE
            navigate('/user/dashboard');

        } catch (error) {
            console.error("Login failed:", error);

            const errorMsg = error.response?.data || "Invalid username or password";

            // 1. Show the text alert (Hindi/English)
            showAlert(`लॉगिन फ़ेल हो गया। (${errorMsg})`, "error");

            // 2. SPEAK THE FAILURE MESSAGE (English default)
            await speakPrompt("Login failed! Invalid username or password.");
        }
    };

    // --- Voice Input Field Component ---
    const LoginVoiceInputField = ({ IconComponent, name, placeholder, value, onChange, onClickMic, onClickStop, isFieldActive }) => (
        <div style={inputGroupStyle}>
            <IconComponent style={iconStyle} />
            <input
                name={name}
                type={name === 'password' ? 'password' : 'text'}
                placeholder={placeholder}
                value={value}
                onChange={handleChange}
                style={inputStyle}
                required
                readOnly={isFieldActive}
            />

            {isFieldActive ? (
                <button type="button" onClick={onClickStop} style={stopButtonStyle} title={`Stop Recording`} >
                    <FaStop />
                </button>
            ) : (
                <button type="button" onClick={onClickMic} disabled={isRecording} style={micButtonStyle(isFieldActive)} title={`Voice Input for ${placeholder}`} >
                    <FaMicrophone />
                </button>
            )}
            {isFieldActive && <span style={listeningIndicatorStyle}>...</span>}
        </div>
    );


    // --- Render ---
    return (
        <div style={containerStyle}>
            <div style={headerStyle}>User Login</div>

            {alert && (
                <div style={alertStyle(alert.type)}>
                    <FaMobileAlt style={{ marginRight: '10px' }} />
                    {alert.message}
                </div>
            )}

            <form onSubmit={handleLogin} style={formStyle}>

                {/* User Name Input - Calls setupAndStartRecording('name') */}
                <LoginVoiceInputField
                    IconComponent={FaUser}
                    name="name"
                    placeholder="User Name (नाम)"
                    value={form.name}
                    onChange={handleChange}
                    onClickMic={() => setupAndStartRecording('name')}
                    onClickStop={stopRecording}
                    isFieldActive={listeningTo === 'name'}
                />

                {/* Password Input - Calls setupAndStartRecording('password') */}
                <LoginVoiceInputField
                    IconComponent={FaLock}
                    name="password"
                    placeholder="Password (पासवर्ड)"
                    value={form.password}
                    onChange={handleChange}
                    onClickMic={() => setupAndStartRecording('password')}
                    onClickStop={stopRecording}
                    isFieldActive={listeningTo === 'password'}
                />

                <button type="submit" style={submitButtonStyle} disabled={isRecording}>
                    <FaSignInAlt style={{ marginRight: '10px' }} /> LOGIN
                </button>

                {/* Link to Registration page */}
                <p style={{ textAlign: 'center', margin: '15px 0' }}>
                    New User? <Link to="/user/register" style={{ color: '#0288d1', fontWeight: 'bold' }}>Register Here</Link>
                </p>
            </form>
        </div>
    );
}

// --- Styles (kept local for completeness) ---
const containerStyle = { maxWidth: '400px', margin: '50px auto', padding: '30px', backgroundColor: '#ffffff', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)', };
const headerStyle = { color: '#01579b', marginBottom: '30px', fontSize: '24px', fontWeight: '700', textAlign: 'center', };
const formStyle = { display: 'flex', flexDirection: 'column', gap: '20px' };
const inputGroupStyle = { position: 'relative', display: 'flex', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: '12px', border: '1px solid #dcdcdc', padding: '0 5px', boxShadow: '0 2px 5px rgba(0, 0, 0, 0.05)', };
const iconStyle = { color: '#01579b', fontSize: '18px', margin: '0 10px' };
const inputStyle = { flexGrow: 1, border: 'none', padding: '12px 0', fontSize: '16px', outline: 'none', backgroundColor: 'transparent', };
const micButtonStyle = (isActive) => ({ width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: isActive ? '#d32f2f' : '#01579b', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', marginRight: '5px', transition: 'background-color 0.2s' });
const stopButtonStyle = { width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#d32f2f', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', marginRight: '5px', transition: 'background-color 0.2s', };
const listeningIndicatorStyle = { color: '#d32f2f', fontSize: '24px', lineHeight: '0', fontWeight: 'bold', marginLeft: '5px', };
const alertStyle = (type) => ({ padding: '12px', marginBottom: '20px', borderRadius: '8px', fontWeight: 'bold', display: 'flex', alignItems: 'center', backgroundColor: type === 'success' ? '#e8f5e9' : type === 'error' ? '#ffebee' : '#fff8e1', color: type === 'success' ? '#2e7d32' : type === 'error' ? '#c62828' : '#ff8f00', border: `1px solid ${type === 'success' ? '#a5d6a7' : type === 'error' ? '#ef9a9a' : '#ffd54f'}`, });
const submitButtonStyle = { backgroundColor: '#01579b', color: 'white', padding: '15px 20px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold', width: '100%', transition: 'background-color 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', };

export default UserLogin;