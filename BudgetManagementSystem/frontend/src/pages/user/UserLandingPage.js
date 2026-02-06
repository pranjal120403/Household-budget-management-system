import React from 'react';
import { Link } from 'react-router-dom';
import { FaSignInAlt, FaUserPlus, FaVolumeUp } from 'react-icons/fa';
import axios from 'axios';

// --- Global TTS Management (Copied from UserLogin/SetBudget for consistency) ---
const SYNTHESIZE_ENDPOINT = "http://localhost:8080/api/speech/synthesize";
let currentAudioSource = null;
let currentAudioContext = null;

// TTS Utility Function - Stops previous audio and plays new one
const speakPrompt = async (text, langCode = 'en-US') => {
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
                currentAudioSource.onended = resolve;
                currentAudioSource.start(0);
            });
        });

    } catch (error) {
        console.error("Text-to-Speech failed:", error);
        return Promise.resolve();
    }
};

const stopSpeech = () => {
    if (currentAudioSource) {
        currentAudioSource.stop();
        currentAudioSource = null;
    }
};


function UserLandingPage() {
    // TTS Prompts
    const prompts = {
        'register': 'To create a new account, please click on the Register circle.',
        'login': 'To access your existing account, please click on the Login circle.',
    };

    const handleMouseEnter = (action) => {
        stopSpeech(); // Stop previous speech
        speakPrompt(prompts[action], 'en-US'); // Default to English prompt
    };

    // Use an onMouseLeave handler to stop the speech when the user moves the mouse away
    const handleMouseLeave = () => {
        stopSpeech();
    };

    // --- Styles ---
    const pageStyle = {
        padding: '50px',
        textAlign: 'center',
        minHeight: '80vh',
        backgroundColor: '#f5f5f5',
    };

    const circleStyle = (color) => ({
        width: '200px',
        height: '200px',
        borderRadius: '50%',
        backgroundColor: color,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 'bold',
        fontSize: '20px',
        textDecoration: 'none',
        boxShadow: '0 8px 15px rgba(0,0,0,0.2)',
        transition: 'transform 0.3s, box-shadow 0.3s',
    });

    const circleContainerStyle = {
        display: 'flex',
        justifyContent: 'center',
        gap: '80px',
        marginTop: '50px',
    };

    return (
        <div style={pageStyle}>
            <h1 style={{ color: '#01579b', fontSize: '36px', marginBottom: '10px' }}>
                Welcome to Financial Assistant
            </h1>
            <p style={{ color: '#555', fontSize: '18px', marginBottom: '50px' }}>
                To access your personal financial tools, please choose an option below.
            </p>

            <div style={circleContainerStyle}>

                {/* 1. Register Circle */}
                <Link
                    to="/user/register"
                    style={circleStyle('#2e7d32')}
                    onMouseEnter={() => handleMouseEnter('register')}
                    onMouseLeave={handleMouseLeave}
                >
                    <FaUserPlus size={50} style={{ marginBottom: '10px' }} />
                    Register
                    <FaVolumeUp size={15} style={{ marginTop: '10px' }} />
                </Link>

                {/* 2. Login Circle */}
                <Link
                    to="/user/login"
                    style={circleStyle('#1976d2')}
                    onMouseEnter={() => handleMouseEnter('login')}
                    onMouseLeave={handleMouseLeave}
                >
                    <FaSignInAlt size={50} style={{ marginBottom: '10px' }} />
                    Login
                    <FaVolumeUp size={15} style={{ marginTop: '10px' }} />
                </Link>

            </div>

            <p style={{ marginTop: '60px', color: '#888' }}>
                *Hover over the circles for voice instructions.
            </p>
        </div>
    );
}

export default UserLandingPage;