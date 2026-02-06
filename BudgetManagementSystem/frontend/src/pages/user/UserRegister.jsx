import React, { useState, useRef } from "react";
import axios from "axios";
import {
    FaUser, FaLock, FaPhoneAlt, FaCity, FaMapMarkedAlt,
    FaLanguage, FaGenderless, FaAddressBook, FaMicrophone, FaStop, FaVolumeUp,
    FaPlus, FaMinus, FaAssistiveListeningSystems, FaCheckCircle, FaMobileAlt
} from 'react-icons/fa';

// --- 1. Supported Languages and Backend Endpoints ---
const SUPPORTED_LANGUAGES = {
    'English': 'en-US',
    'Hindi': 'hi-IN',
};
const LANGUAGE_OPTIONS = Object.keys(SUPPORTED_LANGUAGES);
const VALIDATION_MESSAGE_HINDI = "माफ़ कीजिए, केवल हिंदी और इंग्लिश समर्थित हैं। कृपया दोबारा चुनिए।";

// Backend API Endpoints (Assumes your Spring Boot app is running on 8080)
const BACKEND_BASE_URL = "http://localhost:8080/api/speech";
const RECOGNIZE_ENDPOINT = `${BACKEND_BASE_URL}/recognize`;
const SYNTHESIZE_ENDPOINT = `${BACKEND_BASE_URL}/synthesize`;

// CRITICAL FIX: This URL must be used for saving user data.
const REGISTER_USER_ENDPOINT = "http://localhost:8080/api/users"; // This maps to UserController.java @PostMapping

// --- 2. Main Component ---
function UserRegister() {
    const [form, setForm] = useState({
        name: "", password: "defaultpassword", phoneNo: "", city: "", state: "",
        language: "", gender: "", address: "", subusers: [], role: "user",
    });
    const [listeningTo, setListeningTo] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [alert, setAlert] = useState(null);
    const [isLanguageSelected, setIsLanguageSelected] = useState(false);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const audioStreamRef = useRef(null);
    const audioContextRef = useRef(null);
    // ⭐ NEW REF: To track and stop the current TTS audio playback source
    const audioSourceRef = useRef(null);

    // --- Helper Functions ---
    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubuserChange = (index, field, value) => {
        setForm((prev) => {
            const newSubs = prev.subusers ? [...prev.subusers] : [];
            newSubs[index] = { ...newSubs[index], [field]: value };
            return { ...prev, subusers: newSubs };
        });
    };

    const addSubuserField = () => {
        setForm((prev) => ({
            ...prev,
            subusers: [...(prev.subusers || []), { name: "", gender: "" }],
        }));
    };

    const removeSubuserField = (index) => {
        setForm((prev) => {
            const newSubs = [...(prev.subusers || [])];
            newSubs.splice(index, 1);
            return { ...prev, subusers: newSubs };
        });
    };

    const showAlert = (message, type) => {
        setAlert({ message, type });
        setTimeout(() => setAlert(null), 4000);
    };

    const getLangCode = () => SUPPORTED_LANGUAGES[form.language] || 'hi-IN';

    // --- Audio Playback Functions (TTS Core) ---

    // 1. Play raw audio data 
    const playAudio = async (audioData, onEndedCallback) => {
        if (!audioData) return;

        try {
            setIsPlayingAudio(true);
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            }

            const audioBuffer = await audioContextRef.current.decodeAudioData(audioData);
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);

            // ⭐ FIX: Store the audio source node
            audioSourceRef.current = source;

            source.start(0);

            source.onended = () => {
                // ⭐ FIX: Clear the audio source ref on natural completion
                audioSourceRef.current = null;
                setIsPlayingAudio(false);
                if (onEndedCallback) {
                    onEndedCallback();
                }
            };
        } catch (error) {
            console.error("Error playing audio:", error);
            showAlert("Failed to play audio.", "error");
            // ⭐ FIX: Clear the audio source ref on error
            audioSourceRef.current = null;
            setIsPlayingAudio(false);
        }
    };

    // 2. Text-to-Speech (TTS) Function: Calls Backend
    const speakPrompt = async (text, langCode = getLangCode(), onEndedCallback = null) => {
        if (isPlayingAudio) {
            // If audio is already playing, stop it first to interrupt
            stopRecording();
        }

        try {
            // Set isPlayingAudio true BEFORE the API call to block simultaneous recording attempts
            setIsPlayingAudio(true);
            const response = await axios.post(SYNTHESIZE_ENDPOINT, { text, langCode }, {
                responseType: 'arraybuffer'
            });
            const audioBlob = new Blob([response.data], { type: 'audio/mpeg' });

            // ⭐ CRITICAL FIX: Use FileReader for robust ArrayBuffer conversion
            const arrayBuffer = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsArrayBuffer(audioBlob);
            });
            // ⭐ END CRITICAL FIX

            playAudio(arrayBuffer, onEndedCallback);

        } catch (error) {
            console.error("Error synthesizing speech:", error);
            if (error.response) {
                const errorData = new TextDecoder().decode(error.response.data);
                console.error("Backend Error Data:", errorData);
            }
            showAlert("Error speaking prompt. Check TTS API status.", "error");
            setIsPlayingAudio(false);
        }
    };

    // 3. Confirmation/Read-back Function
    const speakConfirmation = (fieldName, index = null) => {
        const langCode = getLangCode();
        let value;
        let confirmationText = "";

        if (index !== null) {
            value = form.subusers[index][fieldName];
            const name = form.subusers[index].name;
            const fieldDisplay = fieldName === 'name' ? 'नाम' : 'लिंग';
            confirmationText = langCode === 'hi-IN'
                ? `${name || 'इस सदस्य'} के लिए ${fieldDisplay} ${value} दर्ज किया गया है।`
                : `${value} entered as the ${fieldName} for ${name || 'this member'}.`;
        } else {
            value = form[fieldName];
            if (!value) return;

            if (fieldName === 'gender') {
                const genderMap = { 'Male': 'पुरुष', 'Female': 'महिला', 'Other': 'अन्य' };
                const genderDisplay = langCode === 'hi-IN' ? (genderMap[value] || value) : value;
                confirmationText = langCode === 'hi-IN'
                    ? `आपने लिंग ${genderDisplay} चुना है।`
                    : `You have selected the gender ${genderDisplay}.`;
            } else if (fieldName === 'phoneNo') {
                confirmationText = langCode === 'hi-IN'
                    ? `आपने फोन नंबर ${value.split('').join(' ')} दिया है।`
                    : `You have entered the phone number ${value.split('').join(' ')}.`;
            } else if (fieldName === 'password') {
                confirmationText = langCode === 'hi-IN'
                    ? `सुरक्षा पासवर्ड सेट हो गया है।`
                    : `Security password has been set.`;
            } else {
                confirmationText = langCode === 'hi-IN'
                    ? `आपने ${value} दर्ज किया है।`
                    : `You have entered ${value}.`;
            }
        }
        speakPrompt(confirmationText, langCode);
    };


    // --- Speech-to-Text (STT) Function: Handles All Recognition Results ---
    const sendAudioForRecognition = async (audioBlob, fieldKey) => {
        if (!audioBlob) return;

        const isSubuser = typeof fieldKey !== 'string';
        const fieldName = isSubuser ? fieldKey.field : fieldKey;
        const index = isSubuser ? fieldKey.index : null;

        const displayFieldName = isSubuser
            ? `उपयोगकर्ता ${index + 1} ${fieldName}`
            : fieldName;

        const langCode = SUPPORTED_LANGUAGES[form.language] || 'en-US';

        // Clean up recording state (This runs when recording stops naturally or is forced stopped)
        setIsRecording(false);
        setListeningTo(null);
        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
        }

        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'voice_input.webm');
            formData.append('langCode', langCode);
            formData.append('fieldName', displayFieldName);

            showAlert(`प्रोसेसिंग चल रही है...`, "info");

            const response = await axios.post(RECOGNIZE_ENDPOINT, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const recognizedText = response.data.transcript;
            if (recognizedText) {

                if (fieldKey === 'language') {
                    validateAndSetLanguage(recognizedText);
                    return;
                }

                let processedResult = recognizedText;

                if (!isSubuser) {
                    if (fieldName === 'phoneNo') {
                        const digits = recognizedText.replace(/\D/g, '').substring(0, 10);
                        if (digits.length === 10) {
                            processedResult = digits;
                        } else {
                            speakPrompt(langCode === 'hi-IN' ? "फोन नंबर दस अंकों का होना चाहिए। कृपया दोबारा बोलिए।" : "Phone number must be 10 digits. Please try again.", langCode);
                            processedResult = "";
                        }
                    } else if (fieldName === 'gender') {
                        const genderKeywords = { 'male': 'Male', 'female': 'Female', 'other': 'Other', 'पुरुष': 'Male', 'महिला': 'Female', 'अन्य': 'Other' };
                        const foundGender = Object.keys(genderKeywords).find(key => recognizedText.toLowerCase().includes(key));
                        processedResult = foundGender ? genderKeywords[foundGender] : '';
                        if (!foundGender) {
                            speakPrompt(langCode === 'hi-IN' ? "लिंग पहचान नहीं पाए। कृपया 'पुरुष', 'महिला' या 'अन्य' बोलिए।" : "Gender not recognized. Please say 'Male', 'Female', or 'Other'.", langCode);
                        }
                    }

                    if (processedResult) {
                        setForm((prev) => ({ ...prev, [fieldName]: processedResult }));
                        showAlert(`इनपुट दर्ज हुआ: ${recognizedText}`, "success");
                        speakConfirmation(fieldName);
                    }

                } else {
                    const { field, index } = fieldKey;

                    if (field === 'gender') {
                        const genderKeywords = { 'male': 'Male', 'female': 'Female', 'other': 'Other', 'पुरुष': 'Male', 'महिला': 'Female', 'अन्य': 'Other' };
                        const foundGender = Object.keys(genderKeywords).find(key => recognizedText.toLowerCase().includes(key));
                        processedResult = foundGender ? genderKeywords[foundGender] : '';
                        if (!foundGender) {
                            speakPrompt(langCode === 'hi-IN' ? "लिंग पहचान नहीं पाए। कृपया 'पुरुष', 'महिला' या 'अन्य' बोलिए।" : "Gender not recognized. Please say 'Male', 'Female', or 'Other'.", langCode);
                            return;
                        }
                    }

                    if (processedResult) {
                        handleSubuserChange(index, field, processedResult);
                        showAlert(`उपयोगकर्ता ${index + 1} इनपुट दर्ज हुआ: ${recognizedText}`, "success");
                        speakConfirmation(field, index);
                    }
                }
            } else {
                speakPrompt(langCode === 'hi-IN' ? "आवाज पहचान नहीं पाए। कृपया दोबारा बोलिए।" : "Could not recognize speech. Please try again.", langCode);
            }
        } catch (error) {
            console.error("Error sending audio for recognition:", error);
            showAlert("आवाज प्रोसेसिंग फ़ेल हो गई।", "error");
        }
    };

    // --- MediaRecorder Core Logic (Shared) ---
    const setupAndStartRecording = async (fieldKey, prompt) => {
        if (isRecording || isPlayingAudio) {
            showAlert("पहले से ही रिकॉर्डिंग या प्लेबैक चल रहा है।", "info");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                // Note: The stream is cleaned up here in sendAudioForRecognition or in stopRecording
                sendAudioForRecognition(audioBlob, fieldKey);
            };

            setIsRecording(true);
            setListeningTo(fieldKey);

            mediaRecorderRef.current.start();
            mediaRecorderRef.current.pause();

            const resumeRecorderCallback = () => {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state === "paused") {
                    mediaRecorderRef.current.resume();
                    console.log("Recorder resumed after prompt finished.");
                }
            };

            // Call speakPrompt, which internally handles stopping any previous audio
            speakPrompt(prompt, getLangCode(), resumeRecorderCallback);

        } catch (error) {
            console.error("Error accessing microphone:", error);
            showAlert("माइक्रोफोन एक्सेस फ़ेल हो गया।", "error");
            setIsRecording(false);
            setListeningTo(null);
            if (audioStreamRef.current) {
                audioStreamRef.current.getTracks().forEach(track => track.stop());
                audioStreamRef.current = null;
            }
        }
    };

    // --- Public Recorder Functions ---
    const startMainFieldRecording = (fieldName, prompt) => {
        setupAndStartRecording(fieldName, prompt);
    };

    const startSubuserFieldRecording = (index, fieldName, prompt) => {
        setupAndStartRecording({ index, field: fieldName }, prompt);
    };

    /**
     * Stops the media recorder, the microphone stream, AND the TTS audio playback.
     */
    const stopRecording = () => {

        // 1. Stop Audio Playback (TTS)
        if (audioSourceRef.current) {
            if (typeof audioSourceRef.current.stop === 'function') {
                audioSourceRef.current.stop();
            }
            audioSourceRef.current = null;
            console.log("TTS audio playback explicitly stopped.");
        }

        // 2. Stop the MediaRecorder if it's active
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            // Check if recording was active, if so, force stop and clear the audio chunks
            if (isRecording) {
                // Stop the recorder which triggers onstop event and processing
                mediaRecorderRef.current.stop();
                audioChunksRef.current = [];
            }
            console.log("Recorder explicitly stopped by user.");
        }

        // 3. Explicitly stop all tracks on the media stream (the microphone itself)
        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
            console.log("Microphone stream closed.");
        }

        // 4. Reset state
        setIsRecording(false);
        setListeningTo(null);
        setIsPlayingAudio(false);
        showAlert("वॉइस इनपुट रोक दिया गया।", "info");
    };

    // --- Language Validation Logic (Frontend) ---
    const validateAndSetLanguage = (spokenText) => {
        const foundLanguage = LANGUAGE_OPTIONS.find(lang =>
            spokenText.toLowerCase().includes(lang.toLowerCase())
        );
        const langCode = foundLanguage ? SUPPORTED_LANGUAGES[foundLanguage] : 'hi-IN';

        if (foundLanguage) {
            setForm(prev => ({ ...prev, language: foundLanguage }));
            setIsLanguageSelected(true);

            const namePrompt = langCode === 'hi-IN' ? "धन्यवाद! अब आप अपना नाम बोलिए।" : "Thank you! Now please say your name.";
            speakPrompt(namePrompt, langCode);
        } else {
            speakPrompt(VALIDATION_MESSAGE_HINDI, 'hi-IN');
            showAlert(`असमर्थित भाषा। केवल हिंदी और इंग्लिश समर्थित हैं।`, "error");
        }
    };

    const handleInitialInteraction = async (actionType) => {
        if (isRecording || isPlayingAudio) {
            showAlert("Please wait for current action to finish.", "info");
            return;
        }

        const initialPrompt = "कृपया भाषा चुनिए। केवल हिंदी और इंग्लिश समर्थित हैं।";

        if (actionType === 'prompt') {
            await speakPrompt(initialPrompt, 'hi-IN');
        } else if (actionType === 'record') {
            await setupAndStartRecording('language', initialPrompt);
        }
    };

    // ------------------- SUBMISSION HANDLER -------------------
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name || !form.phoneNo || !form.language) {
            showAlert("कृपया सभी आवश्यक फ़ील्ड भरें।", "error");
            return;
        }
        if (form.phoneNo.length !== 10) {
            showAlert("फोन नंबर 10 अंकों का होना चाहिए।", "error");
            return;
        }

        try {
            await axios.post(REGISTER_USER_ENDPOINT, form);

            speakPrompt(getLangCode() === 'hi-IN' ? "उपयोगकर्ता सफलतापूर्वक पंजीकृत हो गया!" : "User Registered Successfully!", getLangCode());
            showAlert("पंजीकरण सफल!", "success");

            setForm({ name: "", password: "defaultpassword", phoneNo: "", city: "", state: "", language: "", gender: "", address: "", subusers: [], role: "user" });
            setIsLanguageSelected(false);

        } catch (error) {
            console.error("Registration failed:", error);
            const errorMsg = error.response?.data?.message || error.message;
            showAlert(`पंजीकरण फ़ेल हो गया। (${errorMsg})`, "error");
        }
    };

    // --- Render Helpers ---
    const mainFields = [
        { Icon: FaUser, name: "name", label: "आपका नाम (Your Name)", promptHi: "अपना नाम बोलिए" },
        { Icon: FaLock, name: "password", label: "पासवर्ड (Security Pin)", promptHi: "अपना चार अंकों का सुरक्षा पिन बोलिए" },
        { Icon: FaPhoneAlt, name: "phoneNo", label: "फ़ोन नंबर (10 digits)", promptHi: "अपना दस अंकों का फोन नंबर बोलिए" },
        { Icon: FaCity, name: "city", label: "शहर (City)", promptHi: "अपना शहर बोलिए" },
        { Icon: FaMapMarkedAlt, name: "state", label: "राज्य (State)", promptHi: "अपना राज्य बोलिए" },
        { Icon: FaGenderless, name: "gender", label: "लिंग (Gender)", promptHi: "अपना लिंग बोलिए: पुरुष, महिला, या अन्य", type: "select", options: ['Male', 'Female', 'Other'] },
        { Icon: FaAddressBook, name: "address", label: "पता (Address)", promptHi: "अपना पता बोलिए" }
    ];

    const renderVoiceInputField = ({ Icon, name, label, promptHi, type = 'text', options = [] }) => (
        <VoiceInputField
            key={name}
            IconComponent={Icon}
            name={name}
            placeholder={label}
            value={form[name]}
            onChange={handleChange}
            onClickMic={() => startMainFieldRecording(name, promptHi)}
            onClickStop={stopRecording}
            onClickConfirm={() => speakConfirmation(name)}
            // Pass down all audio states for rendering the stop button correctly
            isFieldActive={isRecording && listeningTo === name}
            isAnyAudioActive={isRecording || isPlayingAudio}
            prompt={promptHi}
            type={type}
            options={options}
            isDisabled={isRecording || isPlayingAudio}
        />
    );

    return (
        <div style={containerStyle}>
            <div style={headerStyle}>User Registration</div>

            {/* Alert */}
            {alert && (
                <div style={alertStyle(alert.type)}>
                    <FaMobileAlt style={{ marginRight: '10px' }} />
                    {alert.message}
                </div>
            )}

            <form onSubmit={handleSubmit} style={formStyle}>

                {/* 1. Language Selection */}
                {!isLanguageSelected && (
                    <div style={initialInputContainerStyle}>
                        <h3 style={{ color: '#01579b', textAlign: 'center' }}> 1. Voice Language Selection </h3>
                        <p style={{ textAlign: 'center', margin: 0, color: '#444', fontWeight: 'bold' }}> **हिंदी या English** बोलकर चुनें </p>
                        <div style={micRowStyle}>
                            <button
                                type="button"
                                onClick={() => handleInitialInteraction('record')}
                                style={bigMicButtonStyle(isRecording && listeningTo === 'language')}
                                title="Click to Speak Language"
                                disabled={isRecording || isPlayingAudio}
                            >
                                <FaMicrophone style={{ fontSize: '40px' }} />
                                {isRecording && listeningTo === 'language' && <span style={listeningIndicatorStyle}>...</span>}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleInitialInteraction('prompt')}
                                style={promptIconStyle}
                                title="Listen to Instructions"
                                disabled={isRecording || isPlayingAudio}
                            >
                                <FaAssistiveListeningSystems style={{ fontSize: '30px' }} />
                            </button>
                        </div>
                        {/* Show stop button if recording or playing audio during language selection */}
                        {(isRecording || isPlayingAudio) && listeningTo === 'language' && (
                            <button type="button" onClick={stopRecording} style={stopButtonStyleSmall} disabled={!(isRecording || isPlayingAudio)}>
                                <FaStop /> Stop
                            </button>
                        )}
                    </div>
                )}

                {/* 2. Main Registration Form */}
                {isLanguageSelected && (
                    <>
                        <div style={chosenLanguageStyle}>
                            <FaLanguage style={{ marginRight: '10px' }} /> **Selected Language:** {form.language}
                        </div>

                        {/* Render Main Fields */}
                        {mainFields.map(renderVoiceInputField)}

                        {/* 3. Subusers Section */}
                        <div style={subuserSectionStyle}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                                <h3 style={{ margin: 0, color: '#444' }}>Other Family Members</h3>
                                <button type="button" onClick={addSubuserField} style={addSubuserButtonStyle} disabled={isRecording || isPlayingAudio}>
                                    <FaPlus /> Add Member
                                </button>
                            </div>
                            {(form.subusers || []).map((s, idx) => (
                                <div key={idx} style={subuserVerticalRowStyle}>

                                    {/* Subuser Name Input (Stacked) */}
                                    <SubuserVoiceField
                                        index={idx}
                                        field="name"
                                        value={s.name || ""}
                                        placeholder={`Member ${idx + 1} Name`}
                                        IconComponent={FaUser}
                                        prompt={getLangCode() === 'hi-IN' ? `सदस्य ${idx + 1} का नाम बोलिए` : `Say name for member ${idx + 1}`}
                                        onChange={handleSubuserChange}
                                        onClickMic={() => startSubuserFieldRecording(idx, 'name', getLangCode() === 'hi-IN' ? `सदस्य ${idx + 1} का नाम बोलिए` : `Say name for member ${idx + 1}`)}
                                        onClickStop={stopRecording}
                                        onClickConfirm={() => speakConfirmation('name', idx)}
                                        isFieldActive={listeningTo && listeningTo.index === idx && listeningTo.field === 'name'}
                                        isAnyAudioActive={isRecording || isPlayingAudio}
                                        isDisabled={isRecording || isPlayingAudio}
                                    />

                                    {/* Subuser Gender Input (Stacked) */}
                                    <SubuserVoiceField
                                        index={idx}
                                        field="gender"
                                        value={s.gender || ""}
                                        placeholder={`Member ${idx + 1} Gender`}
                                        IconComponent={FaGenderless}
                                        prompt={getLangCode() === 'hi-IN' ? `सदस्य ${idx + 1} का लिंग बोलिए: पुरुष, महिला, या अन्य` : `Say gender for member ${idx + 1}: Male, Female, or Other`}
                                        type="select"
                                        options={['Male', 'Female', 'Other']}
                                        onChange={handleSubuserChange}
                                        onClickMic={() => startSubuserFieldRecording(idx, 'gender', getLangCode() === 'hi-IN' ? `सदस्य ${idx + 1} का लिंग बोलिए: पुरुष, महिला, या अन्य` : `Say gender for member ${idx + 1}: Male, Female, or Other`)}
                                        onClickStop={stopRecording}
                                        onClickConfirm={() => speakConfirmation('gender', idx)}
                                        isFieldActive={listeningTo && listeningTo.index === idx && listeningTo.field === 'gender'}
                                        isAnyAudioActive={isRecording || isPlayingAudio}
                                        isDisabled={isRecording || isPlayingAudio}
                                    />

                                    {/* Remove Button (Full width at bottom) */}
                                    <button
                                        type="button"
                                        onClick={() => removeSubuserField(idx)}
                                        style={removeSubuserButtonStyleVertical}
                                        disabled={isRecording || isPlayingAudio}
                                    >
                                        <FaMinus /> Remove Member
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* 4. Submit Button */}
                        <button type="submit" style={submitButtonStyle} disabled={isRecording || isPlayingAudio}>
                            <FaCheckCircle style={{ marginRight: '10px' }} /> REGISTER
                        </button>
                    </>
                )}
            </form>
        </div>
    );
}

// --- 3. Reusable VoiceInputField Component (General) --- 
const VoiceInputField = ({ IconComponent, name, placeholder, value, onChange, onClickMic, onClickStop, onClickConfirm, isFieldActive, isAnyAudioActive, prompt, type = 'text', options = [], isDisabled }) => (
    <div style={inputGroupStyle}>
        <IconComponent style={iconStyle} />
        {/* Input / Select */}
        {type === 'select' ? (
            <select name={name} value={value} onChange={onChange} style={inputStyle} disabled={isDisabled} required >
                <option value="">{placeholder}</option>
                {options.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                ))}
            </select>
        ) : (
            // Note: readOnly=true prevents manual typing, forcing voice input
            <input name={name} type={name === 'password' ? 'text' : type} placeholder={placeholder} value={value} onChange={onChange} style={inputStyle} disabled={isDisabled} required readOnly={true} />
        )}
        {/* Confirmation/Playback Button */}
        {value && !isAnyAudioActive && ( // Show only if value exists and no audio activity
            <button type="button" onClick={onClickConfirm} disabled={isDisabled} style={confirmButtonStyle} title={`Confirm Input: ${value}`} >
                <FaVolumeUp />
            </button>
        )}
        {/* Voice Input Button: Show MIC if inactive, STOP if active (recording or playing prompt) */}
        {isAnyAudioActive ? (
            // Show STOP button if ANY audio is active, ensuring it's at the end
            <button type="button" onClick={onClickStop} style={stopButtonStyle} title={`Stop Recording/Playback`} >
                <FaStop />
            </button>
        ) : (
            // Show MIC button when inactive
            <button type="button" onClick={onClickMic} disabled={isDisabled} style={micButtonStyle(isFieldActive)} title={`Voice Input: ${prompt}`} >
                <FaMicrophone />
            </button>
        )}
        {isFieldActive && <span style={listeningIndicatorStyle}>...</span>}
    </div>
);

// --- 4. Reusable VoiceInputField Component (Subuser Specific) --- 
const SubuserVoiceField = ({ index, field, value, placeholder, IconComponent, prompt, type = 'text', options = [], onChange, onClickMic, onClickStop, onClickConfirm, isFieldActive, isAnyAudioActive, isDisabled }) => (
    <div style={subuserInputGroupStyle}>
        <IconComponent style={iconStyle} />
        {/* Input / Select */}
        {type === 'select' ? (
            <select value={value} onChange={(e) => onChange(index, field, e.target.value)} style={inputStyle} disabled={isDisabled} required={field === 'gender'} >
                <option value="">{placeholder}</option>
                {options.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                ))}
            </select>
        ) : (
            <input type="text" placeholder={placeholder} value={value} onChange={(e) => onChange(index, field, e.target.value)} style={inputStyle} disabled={isDisabled} required readOnly={true} />
        )}
        {/* Confirmation/Playback Button */}
        {value && !isAnyAudioActive && ( // Show only if value exists and no audio activity
            <button type="button" onClick={onClickConfirm} disabled={isDisabled} style={confirmButtonStyle} title={`Confirm Input: ${value}`} >
                <FaVolumeUp />
            </button>
        )}
        {/* Voice Input Button: Show MIC if inactive, STOP if active (recording or playing prompt) */}
        {isAnyAudioActive ? (
            <button type="button" onClick={onClickStop} style={stopButtonStyle} title={`Stop Recording/Playback`} >
                <FaStop />
            </button>
        ) : (
            <button type="button" onClick={onClickMic} disabled={isDisabled} style={micButtonStyle(isFieldActive)} title={`Voice Input: ${prompt}`} >
                <FaMicrophone />
            </button>
        )}
        {isFieldActive && <span style={listeningIndicatorStyle}>...</span>}
    </div>
);


// --- 5. Inline Styles (Copy these or move to UserRegister.css) ---

const containerStyle = {
    maxWidth: '700px',
    margin: '30px auto',
    padding: '30px',
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
};
const headerStyle = {
    color: '#01579b',
    marginBottom: '20px',
    fontSize: '28px',
    fontWeight: '700',
    textAlign: 'center',
};
const formStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
};

const inputGroupStyle = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: '12px',
    border: '1px solid #dcdcdc',
    padding: '0 5px',
    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.05)',
};
const subuserInputGroupStyle = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: '8px',
    border: '1px solid #c0c0c0',
    padding: '5px',
    marginBottom: '10px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
};
const iconStyle = {
    color: '#01579b',
    fontSize: '18px',
    margin: '0 10px'
};
const inputStyle = {
    flexGrow: 1,
    border: 'none',
    padding: '10px 0',
    fontSize: '16px',
    outline: 'none',
    backgroundColor: 'transparent',
};

// --- Helper Style Functions for Buttons and Indicators --- 
const micButtonStyle = (isActive) => ({
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isActive ? '#d32f2f' : '#01579b',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginRight: '5px',
    transition: 'background-color 0.2s'
});

const stopButtonStyle = {
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d32f2f',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginRight: '5px',
    transition: 'background-color 0.2s',
};

const confirmButtonStyle = {
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffa000',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginRight: '5px',
    transition: 'background-color 0.2s',
};
const listeningIndicatorStyle = {
    color: '#d32f2f',
    fontSize: '24px',
    lineHeight: '0',
    fontWeight: 'bold',
    marginLeft: '5px',
};
const initialInputContainerStyle = {
    border: '2px solid #01579b',
    borderRadius: '15px',
    padding: '20px',
    textAlign: 'center',
    marginBottom: '20px',
    backgroundColor: '#e3f2fd',
};
const micRowStyle = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '20px',
    marginTop: '20px',
};
const bigMicButtonStyle = (isActive) => ({
    width: '70px',
    height: '70px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isActive ? '#d32f2f' : '#01579b',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    position: 'relative',
    boxShadow: isActive ? '0 0 20px rgba(211, 47, 47, 0.8)' : '0 4px 15px rgba(0, 87, 155, 0.3)',
});
const promptIconStyle = {
    width: '50px',
    height: '50px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffa000',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    cursor: 'pointer',
};
const stopButtonStyleSmall = {
    backgroundColor: '#d32f2f',
    color: 'white',
    padding: '8px 15px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    marginTop: '15px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    width: '100%',
};
const alertStyle = (type) => ({
    padding: '12px',
    marginBottom: '20px',
    borderRadius: '8px',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: type === 'success' ? '#e8f5e9' : type === 'error' ? '#ffebee' : '#fff8e1',
    color: type === 'success' ? '#2e7d32' : type === 'error' ? '#c62828' : '#ff8f00',
    border: `1px solid ${type === 'success' ? '#a5d6a7' : type === 'error' ? '#ef9a9a' : '#ffd54f'}`,
});
const chosenLanguageStyle = {
    padding: '10px',
    backgroundColor: '#bbdefb',
    color: '#01579b',
    borderRadius: '8px',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '20px',
};
const subuserSectionStyle = {
    border: '2px solid #c0c0c0',
    borderRadius: '12px',
    padding: '20px',
    backgroundColor: '#f5f5f5',
};
const addSubuserButtonStyle = {
    backgroundColor: '#388e3c', color: 'white', padding: '8px 15px', borderRadius: '8px',
    border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px',
    fontSize: '14px',
};
const subuserVerticalRowStyle = {
    border: '1px solid #c0c0c0',
    borderRadius: '10px',
    padding: '10px',
    marginBottom: '15px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    backgroundColor: '#f9f9f9',
};
const removeSubuserButtonStyleVertical = {
    backgroundColor: '#d32f2f', color: 'white', padding: '8px 15px', borderRadius: '8px',
    border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: '5px', marginTop: '10px', width: '100%',
};
const submitButtonStyle = {
    backgroundColor: '#388e3c', color: 'white', padding: '15px 20px', borderRadius: '12px',
    border: 'none', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold', width: '100%',
    transition: 'background-color 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center',
};

export default UserRegister;