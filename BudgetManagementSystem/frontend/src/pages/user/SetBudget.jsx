import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from "axios";
import {
    FaMicrophone,
    FaStop,
    FaMoneyBillWave,
    FaCalendarAlt,
    FaThList,
    FaCheckCircle,
    FaExclamationCircle,
    FaDollarSign,
    FaPlusCircle,
    FaMinus
} from 'react-icons/fa';

// --- 1. Constants and API Endpoints ---
const BACKEND_BASE_URL = "http://localhost:8080/api/speech";
const RECOGNIZE_ENDPOINT = `${BACKEND_BASE_URL}/recognize`;
const SYNTHESIZE_ENDPOINT = `${BACKEND_BASE_URL}/synthesize`;
const CATEGORIES_ENDPOINT = "http://localhost:8080/api/categories";
const SAVE_BUDGET_ENDPOINT = "http://localhost:8080/api/budgets";

// Helper function to map language name to code
const getLangCode = (languageName) => {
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

// TTS Utility Function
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

// --- 3. Prompts & Localization ---
const PROMPTS = {
    'budget_type': {
        'en-US': "Please state the budget type: Monthly or Yearly.",
        'hi-IN': "कृपया बजट का प्रकार बोलें: मासिक या वार्षिक।",
    },
    'budget_amount': {
        'en-US': (type) => `Please state the total budget amount for the ${type}.`,
        'hi-IN': (type) => `कृपया ${type === 'Monthly' ? 'मासिक' : 'वार्षिक'} बजट की कुल राशि बोलिए।`,
    },
    'category_option': {
        'en-US': "Do you want to set budget limits for individual categories? Say Yes or No.",
        'hi-IN': "क्या आप व्यक्तिगत श्रेणियों के लिए बजट सीमा निर्धारित करना चाहते हैं? हाँ या ना बोलिए।",
    },
    'category_prompt': {
        'en-US': (cat) => `This is for the ${cat} category. Please state the budget amount for ${cat}.`,
        'hi-IN': (cat) => `यह ${cat} श्रेणी के लिए है। कृपया ${cat} के लिए बजट राशि बोलिए।`,
    },
    'category_set_feedback': {
        'en-US': (cat, amount) => `You have set ${amount} for the ${cat} category.`,
        'hi-IN': (cat, amount) => `आपने ${amount} ${cat} श्रेणी के लिए निर्धारित किए हैं।`,
    },
    'new_category_prompt': {
        'en-US': "You can now add a new custom category and its budget amount. For example, say 'Car Wash is 500'.",
        'hi-IN': "अब आप एक नई कस्टम श्रेणी और उसकी बजट राशि जोड़ सकते हैं। उदाहरण के लिए, बोलिए 'कार वॉश 500 है'।",
    },
    'save_success': {
        'en-US': "Budget saved successfully!",
        'hi-IN': "बजट सफलतापूर्वक सहेजा गया!",
    },
    'save_failure': {
        'en-US': "Failed to save budget. Please try again.",
        'hi-IN': "बजट सहेजने में विफल। कृपया पुन: प्रयास करें।",
    },
    'recognition_fail': {
        'en-US': "Could not recognize audio. Please try again.",
        'hi-IN': "आवाज पहचान नहीं पाए। कृपया दोबारा बोलिए।",
    },
    'stop': {
        'en-US': "Voice input stopped.",
        'hi-IN': "वॉइस इनपुट रोक दिया गया।",
    }
};


// --- 4. Main Component ---
function SetBudget({ currentUser }) {
    const navigate = useNavigate();

    // --- 1. State Hooks ---
    const [budgetData, setBudgetData] = useState({
        userId: currentUser?.id,
        budgetType: '',
        totalAmount: '',
        categoryBudgets: {},
        customCategoryCount: 0,
        setCategoryLimits: false,
    });
    const [step, setStep] = useState('type');
    const [categories, setCategories] = useState([]);
    const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
    const [alert, setAlert] = useState(null);

    // Recording State Hooks
    const [listeningTo, setListeningTo] = useState(null);
    const [isRecording, setIsRecording] = useState(false);

    // Ref Hooks
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const audioStreamRef = useRef(null);

    // Derived values
    const userLanguage = currentUser?.language || 'English';
    const currentLangCode = getLangCode(userLanguage);

    // --- 2. Utility Callbacks ---
    const getPromptText = useCallback((key, ...args) => {
        const prompt = PROMPTS[key][currentLangCode] || PROMPTS[key]['en-US'];
        return typeof prompt === 'function' ? prompt(...args) : prompt;
    }, [currentLangCode]);

    const showAlert = useCallback((message, type) => {
        setAlert({ message, type });
        setTimeout(() => setAlert(null), 4000);
    }, []);

    // --- 3. Recording Helper Logic (NOT HOOKS) ---
    const cleanupRecording = () => {
        stopSpeech();
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
        }
        audioChunksRef.current = [];
        setIsRecording(false);
        setListeningTo(null);
    }

    const stopRecording = () => {
        cleanupRecording();
        showAlert(getPromptText('stop'), "info");
    };

    const extractAmountAndCategory = (text) => {
        const amountMatch = text.match(/(\d[\d,.]*)/);
        const amount = amountMatch ? amountMatch[0].replace(/[,.]/g, '') : null;

        let categoryName = text.toLowerCase();
        if (amountMatch) {
            categoryName = categoryName.replace(amountMatch[0], '');
        }
        categoryName = categoryName.replace(/(rupees|for|is|cost|amount|and is|value is|done|finish)/g, '').trim();

        categoryName = categoryName.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

        return { categoryName, amount };
    };


    // --- 4. Recognition and Step Flow Logic Callback ---
    const sendAudioForRecognition = useCallback(async (audioBlob, fieldName) => {
        cleanupRecording();
        if (!audioBlob) return;

        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'voice_input.webm');
            formData.append('langCode', currentLangCode); // Use current language for better recognition

            const response = await axios.post(RECOGNIZE_ENDPOINT, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const recognizedText = response.data.transcript.trim();

            if (!recognizedText) {
                showAlert(getPromptText('recognition_fail'), "error");
                return;
            }

            // --- Step-by-Step Processing ---

            if (fieldName === 'budgetType') {
                const type = recognizedText.toLowerCase().includes('month') || recognizedText.toLowerCase().includes('मास') ? 'Monthly' :
                    recognizedText.toLowerCase().includes('year') || recognizedText.toLowerCase().includes('वर्ष') ? 'Yearly' : null;

                if (type) {
                    setBudgetData(prev => ({ ...prev, budgetType: type }));
                    // CONFIRMATION TO USER: Monthly/Yearly budget type set.
                    showAlert(`${type} budget selected.`, "success");
                    setStep('amount');
                    const nextPrompt = getPromptText('budget_amount', type);
                    await speakPrompt(nextPrompt, currentLangCode);
                    setListeningTo('totalAmount');
                } else {
                    showAlert(getPromptText('recognition_fail'), "error");
                }
            }

            else if (fieldName === 'totalAmount') {
                const amount = recognizedText.replace(/\D/g, '');

                if (amount && parseInt(amount) > 0) {
                    setBudgetData(prev => ({ ...prev, totalAmount: amount }));
                    showAlert(`Amount set to ${amount}.`, "success");
                    setStep('category_option');
                    const nextPrompt = getPromptText('category_option');
                    await speakPrompt(nextPrompt, currentLangCode);
                    setListeningTo('categoryOption');
                } else {
                    showAlert("Invalid amount. Please state a number greater than zero.", "error");
                }
            }

            else if (fieldName === 'categoryOption') {
                const setLimits = recognizedText.toLowerCase().includes('yes') || recognizedText.toLowerCase().includes('haan');

                if (setLimits && categories.length > 0) {
                    setBudgetData(prev => ({ ...prev, setCategoryLimits: true }));
                    setStep('category_input');
                    setCurrentCategoryIndex(0);

                    const firstCategory = categories[0];
                    const prompt = getPromptText('category_prompt', firstCategory.name);
                    await speakPrompt(prompt, currentLangCode);
                    setListeningTo(`category_${firstCategory.id}`);
                } else {
                    // FIX: If NO, set category limits to false and move to done step.
                    setBudgetData(prev => ({ ...prev, setCategoryLimits: false }));
                    setStep('done');
                    showAlert("Skipping category limits. Ready to save.", "info");
                }
            }

            else if (fieldName.startsWith('category_')) {
                const amount = recognizedText.replace(/\D/g, '');
                const categoryId = parseInt(fieldName.split('_')[1]);
                const category = categories.find(c => c.id === categoryId);
                const categoryName = category?.name || 'Unknown';

                if (amount) {
                    setBudgetData(prev => ({
                        ...prev,
                        categoryBudgets: { ...prev.categoryBudgets, [categoryId]: amount }
                    }));
                    showAlert(`Budget for ${categoryName} set to ${amount}.`, "success");

                    const nextIndex = currentCategoryIndex + 1;
                    if (nextIndex < categories.length) {
                        setCurrentCategoryIndex(nextIndex);
                        const nextCategory = categories[nextIndex];
                        const prompt = getPromptText('category_prompt', nextCategory.name);
                        await speakPrompt(prompt, currentLangCode);
                        setListeningTo(`category_${nextCategory.id}`);
                    } else {
                        // After last standard category, move to custom
                        const nextPrompt = getPromptText('new_category_prompt');
                        await speakPrompt(nextPrompt, currentLangCode);
                        setListeningTo('customCategory');
                        showAlert("Standard categories complete. Now adding custom ones.", "info");
                    }
                } else {
                    showAlert("Invalid category amount. Please state a number.", "error");
                }
            }

            else if (fieldName === 'customCategory') {
                const { categoryName, amount } = extractAmountAndCategory(recognizedText);

                if (recognizedText.toLowerCase().includes('done') || recognizedText.toLowerCase().includes('finish') || recognizedText.toLowerCase().includes('ख़त्म')) {
                    setStep('done');
                    showAlert("Voice category input finished. Ready to save.", "info");
                } else if (categoryName && amount && parseInt(amount) > 0) {
                    const newCustomCount = budgetData.customCategoryCount + 1;
                    const uniqueKey = `${categoryName.trim()}_custom_${newCustomCount}`;

                    setBudgetData(prev => ({
                        ...prev,
                        categoryBudgets: { ...prev.categoryBudgets, [uniqueKey]: amount },
                        customCategoryCount: newCustomCount
                    }));
                    showAlert(`Custom category '${categoryName}' set to ${amount}.`, "success");

                    const nextPrompt = getPromptText('new_category_prompt');
                    await speakPrompt(nextPrompt, currentLangCode);
                    setListeningTo('customCategory');

                } else {
                    showAlert("Could not extract custom category name and amount. Try: 'Travel is 500' or say 'Done'.", "error");
                }
            }

        } catch (error) {
            console.error("Recognition failed:", error);
            showAlert("Voice processing failed.", "error");
        }
    }, [cleanupRecording, showAlert, getPromptText, setBudgetData, setStep, currentLangCode, categories, setCurrentCategoryIndex, currentCategoryIndex, budgetData.customCategoryCount]);


    // --- 5. Recording Initiation Callback ---
    const startRecording = useCallback(async (fieldName, prompt) => {
        if (isRecording) {
            showAlert("Recording already in progress. Say STOP or click the red button.", "info");
            return;
        }

        if (prompt) {
            await speakPrompt(prompt, currentLangCode);
        }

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
            mediaRecorderRef.current.start();

        } catch (error) {
            console.error("Error accessing microphone:", error);
            showAlert("Microphone access failed. Ensure it's enabled.", "error");
            cleanupRecording();
        }
    }, [isRecording, currentLangCode, showAlert, cleanupRecording, sendAudioForRecognition]);

    // --- 6. Side Effects (useEffect calls) ---

    useEffect(() => {
        if (!currentUser || !currentUser.language) {
            // Should be handled by App.js PrivateRoute, but a fallback is here
            navigate('/user/login');
        }
    }, [currentUser, navigate]);

    useEffect(() => {
        // Initial prompt for budget type
        if (currentUser && step === 'type') {
            speakPrompt(getPromptText('budget_type'), currentLangCode);
            setListeningTo('budgetType');
        }
    }, [step, currentUser, currentLangCode, getPromptText]);

    useEffect(() => {
        // Fetch categories on load
        const fetchCategories = async () => {
            try {
                const response = await axios.get(CATEGORIES_ENDPOINT);
                if (Array.isArray(response.data)) {
                    setCategories(response.data);
                } else {
                    setCategories([]);
                }
            } catch (error) {
                console.error("Failed to fetch categories:", error);
                showAlert("Failed to load categories.", "error");
                setCategories([]);
            }
        };

        if (currentUser) {
            fetchCategories();
        }
    }, [currentUser, showAlert]);

    if (!currentUser) {
        return <div style={{ textAlign: 'center', padding: '50px', color: '#555' }}>Loading... If this persists, please log in again.</div>;
    }

    // --- 7. Submission Logic ---
    const handleSaveBudget = async () => {
        cleanupRecording();

        if (!budgetData.budgetType || !budgetData.totalAmount || parseFloat(budgetData.totalAmount) <= 0) {
            showAlert("Please set a valid budget type and total amount before saving.", "error");
            return;
        }

        try {
            const details = Object.entries(budgetData.categoryBudgets).map(([key, amount]) => {
                const isCustom = isNaN(parseInt(key));

                if (isCustom) {
                    const cleanName = key.split('_custom_')[0];
                    return {
                        categoryId: 0,
                        amount: parseFloat(amount),
                        customCategoryName: cleanName
                    };
                } else {
                    return {
                        categoryId: parseInt(key),
                        amount: parseFloat(amount),
                        customCategoryName: null
                    };
                }
            });


            const payload = {
                userId: budgetData.userId,
                type: budgetData.budgetType,
                amount: parseFloat(budgetData.totalAmount),
                details: details.length > 0 ? details : [] // Send empty array if no categories were set
            };

            await axios.post(SAVE_BUDGET_ENDPOINT, payload);

            showAlert(getPromptText('save_success'), "success");
            await speakPrompt(getPromptText('save_success'), currentLangCode);

            setTimeout(() => navigate('/user/dashboard'), 2000);

        } catch (error) {
            console.error("Budget save API failed:", error);
            const errorMsg = error.response?.data?.message || error.message;
            showAlert(`${getPromptText('save_failure')} Details: ${errorMsg}`, "error");
            await speakPrompt(getPromptText('save_failure'), currentLangCode);
        }
    };

    // --- 8. Render Helpers ---
    const renderCategoryInput = () => {
        if (!budgetData.setCategoryLimits || !Array.isArray(categories) || categories.length === 0) return null;

        const currentCustomBudgets = Object.entries(budgetData.categoryBudgets)
            .filter(([key]) => isNaN(parseInt(key)))
            .map(([key, amount]) => ({
                id: key,
                name: key.split('_custom_')[0],
                amount: amount
            }));

        const isStandardCategoryStep = step === 'category_input' && currentCategoryIndex < categories.length;

        return (
            <div style={categoryListStyle}>
                <h3 style={stepHeaderStyle}>
                    {currentLangCode === 'hi-IN' ? "4. श्रेणी-वार बजट" : "4. Category-Wise Budget"}
                </h3>

                {/* Standard Categories */}
                {categories.map((category, index) => {
                    const isCurrent = index === currentCategoryIndex && isStandardCategoryStep;
                    const amount = budgetData.categoryBudgets[category.id]; // Read as string for input
                    const amountSet = amount && parseFloat(amount) > 0;

                    return (
                        <div
                            key={category.id}
                            style={{ ...categoryRowStyle, border: isCurrent ? '2px solid #0288d1' : '1px solid #ddd' }}

                            // ⭐ HOVER TO SPEAK LOGIC ⭐
                            onMouseEnter={() => {
                                if (!isRecording) {
                                    const promptKey = amountSet ? 'category_set_feedback' : 'category_prompt';
                                    const text = amountSet
                                        ? getPromptText(promptKey, category.name, amount)
                                        : getPromptText(promptKey, category.name);
                                    speakPrompt(text, currentLangCode);
                                }
                            }}
                            onMouseLeave={stopSpeech}
                            // ⭐ END HOVER LOGIC ⭐

                            onClick={() => {
                                if (step === 'category_input' || step === 'done') {
                                    setCurrentCategoryIndex(index);
                                    setListeningTo(`category_${category.id}`);
                                    const prompt = getPromptText('category_prompt', category.name);
                                    startRecording(`category_${category.id}`, prompt);
                                }
                            }}
                        >
                            <FaThList style={iconStyleSmall} />
                            <span style={{ flexGrow: 1, fontWeight: isCurrent ? 'bold' : 'normal' }}>{category.name}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <input
                                    type="number"
                                    placeholder={currentLangCode === 'hi-IN' ? "राशि" : "Amount"}
                                    value={amount || ''}
                                    onChange={(e) => {
                                        setBudgetData(prev => ({
                                            ...prev,
                                            categoryBudgets: { ...prev.categoryBudgets, [category.id]: e.target.value }
                                        }));
                                    }}
                                    onClick={(e) => e.stopPropagation()} // Prevent click from triggering voice input on the row
                                    style={categoryInputStyle}
                                />
                                {/* ⭐ VISUAL CONFIRMATION: Green checkmark if amount is set ⭐ */}
                                {amountSet && <FaCheckCircle style={{ color: '#2e7d32' }} title="Set" />}

                                {isCurrent && listeningTo === `category_${category.id}` && <span style={listeningIndicatorStyle}>...</span>}
                                {isCurrent && (
                                    <button type="button" onClick={(e) => { e.stopPropagation(); startRecording(`category_${category.id}`, getPromptText('category_prompt', category.name)); }} style={micButtonStyle(true, 'small')}>
                                        <FaMicrophone />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}

                {/* Custom Category Input Button */}
                {(step === 'category_input' || step === 'done' || currentCategoryIndex >= categories.length) && (
                    <div
                        style={{ ...categoryRowStyle, border: listeningTo === 'customCategory' ? '2px solid #ff9800' : '1px solid #ffc107', marginTop: '10px' }}
                        onClick={() => startRecording('customCategory', getPromptText('new_category_prompt'))}
                    >
                        <FaPlusCircle style={iconStyleSmall} />
                        <span style={{ flexGrow: 1, fontWeight: 'bold', color: '#ff9800' }}>
                            {currentLangCode === 'hi-IN' ? "नया कस्टम बजट जोड़ें" : "Add New Custom Budget (Voice)"}
                        </span>
                        <button type="button" onClick={(e) => { e.stopPropagation(); startRecording('customCategory', getPromptText('new_category_prompt')); }} style={micButtonStyle(listeningTo === 'customCategory', 'small')}>
                            <FaMicrophone />
                        </button>
                        {listeningTo === 'customCategory' && <span style={listeningIndicatorStyle}>...</span>}
                    </div>
                )}

                {/* Display Current Custom Categories */}
                {currentCustomBudgets.map(customCat => (
                    <div
                        key={customCat.id}
                        style={{ ...categoryRowStyle, border: '1px solid #00acc1', backgroundColor: '#e0f7fa' }}
                        title={customCat.name}
                        // ⭐ HOVER TO SPEAK for Custom Category ⭐
                        onMouseEnter={() => {
                            if (!isRecording) {
                                const text = getPromptText('category_set_feedback', customCat.name, customCat.amount);
                                speakPrompt(text, currentLangCode);
                            }
                        }}
                        onMouseLeave={stopSpeech}
                    // ⭐ END HOVER LOGIC ⭐
                    >
                        <FaThList style={iconStyleSmall} />
                        <span style={{ flexGrow: 1 }}>{customCat.name} (Custom)</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <span style={{ fontWeight: 'bold', color: '#00acc1' }}>
                                {customCat.amount}
                            </span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setBudgetData(prev => {
                                        const newBudgets = { ...prev.categoryBudgets };
                                        delete newBudgets[customCat.id];
                                        return { ...prev, categoryBudgets: newBudgets };
                                    });
                                }}
                                style={removeCustomButtonStyle}
                                title={`Remove ${customCat.name} budget`}
                            >
                                <FaMinus />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        );
    };


    // --- 9. Render Component ---
    return (
        <div style={containerStyle}>
            <div style={headerStyle}>
                <FaMoneyBillWave style={{ marginRight: '10px' }} />
                {currentLangCode === 'hi-IN' ? "बजट निर्धारित करें" : "Set Budget"}
            </div>

            {alert && (
                <div style={alertStyle(alert.type)}>
                    <FaExclamationCircle style={{ marginRight: '10px' }} />
                    {alert.message}
                </div>
            )}

            <div style={formStyle}>

                {/* 1. Budget Type */}
                <h3 style={stepHeaderStyle}>
                    {currentLangCode === 'hi-IN' ? "1. बजट का प्रकार" : "1. Budget Type"}
                </h3>
                <VoiceInputField
                    IconComponent={FaCalendarAlt}
                    name="budgetType"
                    placeholder={currentLangCode === 'hi-IN' ? "मासिक / वार्षिक" : "Monthly / Yearly"}
                    value={budgetData.budgetType}
                    onClickMic={() => startRecording('budgetType', getPromptText('budget_type'))}
                    onClickStop={stopRecording}
                    isFieldActive={listeningTo === 'budgetType'}
                    disabled={step !== 'type'}
                />

                {/* 2. Total Amount */}
                <h3 style={{ ...stepHeaderStyle, opacity: step === 'type' ? 0.5 : 1 }}>
                    {currentLangCode === 'hi-IN' ? "2. कुल राशि" : "2. Total Amount"}
                </h3>
                <VoiceInputField
                    IconComponent={FaDollarSign}
                    name="totalAmount"
                    placeholder={currentLangCode === 'hi-IN' ? "उदाहरण: 10000" : "Example: 10000"}
                    value={budgetData.totalAmount}
                    onClickMic={() => startRecording('totalAmount', getPromptText('budget_amount', budgetData.budgetType))}
                    onClickStop={stopRecording}
                    isFieldActive={listeningTo === 'totalAmount'}
                    disabled={step !== 'amount'}
                    type="number"
                />

                {/* 3. Category Option */}
                <h3 style={{ ...stepHeaderStyle, opacity: step === 'type' || step === 'amount' ? 0.5 : 1 }}>
                    {currentLangCode === 'hi-IN' ? "3. श्रेणी सीमाएँ?" : "3. Category Limits?"}
                </h3>
                <VoiceInputField
                    IconComponent={FaThList}
                    name="categoryOption"
                    placeholder={currentLangCode === 'hi-IN' ? "हाँ / ना" : "Yes / No"}
                    value={budgetData.setCategoryLimits ? (currentLangCode === 'hi-IN' ? 'हाँ' : 'Yes') : (currentLangCode === 'hi-IN' ? 'ना' : 'No')}
                    onClickMic={() => startRecording('categoryOption', getPromptText('category_option'))}
                    onClickStop={stopRecording}
                    isFieldActive={listeningTo === 'categoryOption'}
                    disabled={step !== 'category_option' && step !== 'done' && step !== 'category_input'} // Allow interaction after setting amount
                />

                {/* 4. Category Input List (Optional) */}
                {budgetData.setCategoryLimits && categories.length > 0 && renderCategoryInput()}

                {/* 5. Submit Button */}
                <button
                    type="button"
                    onClick={handleSaveBudget}
                    style={submitButtonStyle}
                    // ⭐ FIXED LOGIC: Only disabled if required fields are missing or recording. ⭐
                    disabled={
                        isRecording ||
                        !budgetData.budgetType ||
                        !budgetData.totalAmount ||
                        parseFloat(budgetData.totalAmount) <= 0
                    }
                >
                    {currentLangCode === 'hi-IN' ? "बजट सहेजें" : "SAVE BUDGET"}
                </button>
            </div>
        </div>
    );
}

// --- 10. Reusable Input Field and Styles ---
const VoiceInputField = ({ IconComponent, name, placeholder, value, onClickMic, onClickStop, isFieldActive, disabled, type = 'text' }) => (
    <div style={inputGroupStyle}>
        <IconComponent style={iconStyle} />
        <input
            name={name}
            type={type}
            placeholder={placeholder}
            value={value}
            readOnly={true}
            style={{ ...inputStyle, backgroundColor: disabled ? '#e0e0e0' : 'white' }}
            disabled={disabled}
        />

        {isFieldActive ? (
            <button type="button" onClick={onClickStop} style={stopButtonStyle} title={`Stop Recording`} >
                <FaStop />
            </button>
        ) : (
            <button type="button" onClick={onClickMic} disabled={disabled || isFieldActive} style={micButtonStyle(isFieldActive)} title={`Voice Input for ${placeholder}`} >
                <FaMicrophone />
            </button>
        )}
        {isFieldActive && <span style={listeningIndicatorStyle}>...</span>}
    </div>
);

const containerStyle = { maxWidth: '600px', margin: '50px auto', padding: '30px', backgroundColor: '#ffffff', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)', };
const headerStyle = { color: '#01579b', marginBottom: '30px', fontSize: '24px', fontWeight: '700', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' };
const stepHeaderStyle = { color: '#0288d1', fontSize: '18px', fontWeight: 'bold', borderBottom: '2px solid #0288d1', paddingBottom: '5px', marginBottom: '10px', transition: 'opacity 0.3s' };
const formStyle = { display: 'flex', flexDirection: 'column', gap: '15px' };
const inputGroupStyle = { position: 'relative', display: 'flex', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: '12px', border: '1px solid #dcdcdc', padding: '0 5px', boxShadow: '0 2px 5px rgba(0, 0, 0, 0.05)', };
const inputStyle = { flexGrow: 1, border: 'none', padding: '12px 0', fontSize: '16px', outline: 'none', backgroundColor: 'transparent', };
const iconStyle = { color: '#01579b', fontSize: '18px', margin: '0 10px' };
const iconStyleSmall = { color: '#01579b', fontSize: '16px', marginRight: '8px' };
const micButtonStyle = (isActive, size = 'normal') => ({
    width: size === 'small' ? '30px' : '40px',
    height: size === 'small' ? '30px' : '40px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: isActive ? '#d32f2f' : '#01579b', color: 'white',
    border: 'none', borderRadius: '8px', cursor: 'pointer', marginRight: '5px', transition: 'background-color 0.2s'
});
const stopButtonStyle = { width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#d32f2f', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', marginRight: '5px', transition: 'background-color 0.2s', };
const listeningIndicatorStyle = { color: '#d32f2f', fontSize: '24px', lineHeight: '0', fontWeight: 'bold', marginLeft: '5px', };
const alertStyle = (type) => ({ padding: '12px', marginBottom: '20px', borderRadius: '8px', fontWeight: 'bold', display: 'flex', alignItems: 'center', backgroundColor: type === 'success' ? '#e8f5e9' : type === 'error' ? '#ffebee' : '#fff8e1', color: type === 'success' ? '#2e7d32' : type === 'error' ? '#c62828' : '#ff8f00', border: `1px solid ${type === 'success' ? '#a5d6a7' : type === 'error' ? '#ef9a9a' : '#ffd54f'}`, });
const submitButtonStyle = { backgroundColor: '#388e3c', color: 'white', padding: '15px 20px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold', width: '100%', transition: 'background-color 0.2s' };

const categoryListStyle = { marginTop: '10px', padding: '15px', border: '1px solid #c0c0c0', borderRadius: '10px', backgroundColor: '#f9f9f9' };
const categoryRowStyle = { padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', backgroundColor: 'white', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' };
const categoryInputStyle = { width: '80px', padding: '5px', borderRadius: '4px', border: '1px solid #ccc', textAlign: 'right' };
const removeCustomButtonStyle = { backgroundColor: '#d32f2f', color: 'white', padding: '5px', borderRadius: '5px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' };

export default SetBudget;