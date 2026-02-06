// src/pages/user/RecordExpense/SubcategorySelect.js

import React, { useState, useEffect } from 'react';
import { FaCheckCircle, FaMicrophone, FaStop, FaVolumeUp } from 'react-icons/fa';

// Correctly import the useVoiceInput hook
import { useVoiceInput } from '../../../utils/VoiceUtils';

function SubcategorySelect({ category, subcategories, currentUser, isHindi, speakPrompt, stopSpeaking, currentLangCode }) {

    const [expenseData, setExpenseData] = useState({
        subcategoryId: null,
        amount: '',
        notes: '',
    });
    const [message, setMessage] = useState('');
    const [listeningTo, setListeningTo] = useState(null);

    // Call the hook directly inside the component body
    const {
        handleSpeechStart,
        handleSpeechStop,
        voiceTranscript,
        isListening,
        setVoiceTranscript
    } = useVoiceInput(currentLangCode);

    // --- Effect to process voice input ---
    useEffect(() => {
        if (listeningTo === 'amount' && voiceTranscript) {
            // Clean transcript to ensure it's a number
            const parsedAmount = parseFloat(voiceTranscript.replace(/[^\d.]/g, ''));

            if (!isNaN(parsedAmount) && parsedAmount > 0) {
                setExpenseData(prev => ({ ...prev, amount: parsedAmount }));
                setMessage(isHindi ? `राशि: ${parsedAmount} दर्ज की गई।` : `Amount: ${parsedAmount} entered.`);
            } else {
                setMessage(isHindi ? 'क्षमा करें, राशि स्पष्ट नहीं है।' : 'Sorry, the amount is not clear.');
            }
            // Reset state
            setListeningTo(null);
            setVoiceTranscript('');
        }
    }, [voiceTranscript, listeningTo, isHindi, setVoiceTranscript]);


    const handleInputChange = (e) => {
        setExpenseData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubcategoryClick = (subCatId) => {
        setExpenseData(prev => ({ ...prev, subcategoryId: subCatId }));
    };

    // --- Card Voice Prompt Logic ---
    const getCardPrompt = (subCat) => {
        let name = isHindi ? subCat.hi_name : subCat.name;

        if (expenseData.subcategoryId === subCat.id && expenseData.amount) {
            return isHindi
                ? `${name} के लिए आपने ${expenseData.amount} दर्ज किया है।`
                : `For ${name}, you entered ${expenseData.amount}.`;
        }
        return isHindi
            ? `${name} चुनें।`
            : `Select ${name}.`;
    };

    const handleSubcatMouseEnter = (subCat) => {
        stopSpeaking();
        speakPrompt(getCardPrompt(subCat), currentLangCode);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!expenseData.subcategoryId || !expenseData.amount) {
            setMessage(isHindi ? 'कृपया उपश्रेणी और राशि दोनों चुनें।' : 'Please select both subcategory and amount.');
            return;
        }

        setMessage(isHindi ? 'खर्च सहेजा जा रहा है...' : 'Saving expense...');

        // Simulate API call
        setTimeout(() => {
            setMessage(isHindi ? 'खर्च सफलतापूर्वक रिकॉर्ड किया गया!' : 'Expense successfully recorded!');
            setExpenseData({ subcategoryId: null, amount: '', notes: '' });
        }, 1500);
    };

    const selectedSubcat = subcategories.find(sc => sc.id === expenseData.subcategoryId);

    // --- START/STOP Voice Functions for AMOUNT ---
    const startAmountVoiceInput = () => {
        speakPrompt(isHindi ? 'कृपया राशि बोलें' : 'Please speak the amount', currentLangCode).then(() => {
            setListeningTo('amount');
            handleSpeechStart();
        });
    }

    const stopAmountVoiceInput = () => {
        setListeningTo(null);
        handleSpeechStop();
    }


    return (
        <div style={subCatContainerStyle}>
            <h3>{isHindi ? `श्रेणी: ${category.hi_name}` : `Category: ${category.name}`}</h3>

            <form onSubmit={handleSubmit}>
                {/* 1. Subcategory Cards */}
                <div style={gridContainerStyle}>
                    {subcategories.map(subCat => (
                        <div
                            key={subCat.id}
                            style={subCat.id === expenseData.subcategoryId ? { ...subCatCardStyle, ...selectedCardStyle } : subCatCardStyle}
                            onClick={() => handleSubcategoryClick(subCat.id)}
                            onMouseEnter={() => handleSubcatMouseEnter(subCat)}
                            onMouseLeave={stopSpeaking}
                        >
                            {subCat.id === expenseData.subcategoryId && <FaCheckCircle style={checkIconStyle} />}
                            <img src={subCat.imageUrl} alt={isHindi ? subCat.hi_name : subCat.name} style={subCatImageStyle} />
                            <h5 style={subCatTitleStyle}>{isHindi ? subCat.hi_name : subCat.name}</h5>
                            <FaVolumeUp size={12} style={volumeSubIconStyle} />
                        </div>
                    ))}
                </div>

                {/* 2. Amount and Notes Field - Voice Input */}
                <div style={formSectionStyle}>
                    <p style={labelStyle}>
                        {isHindi ? 'चयनित उपश्रेणी:' : 'Selected Subcategory:'}
                        <strong> {selectedSubcat ? (isHindi ? selectedSubcat.hi_name : selectedSubcat.name) : (isHindi ? 'कोई नहीं' : 'None')}</strong>
                    </p>

                    <label style={labelStyle}>{isHindi ? 'राशि (Amount):' : 'Amount:'}</label>
                    <div style={inputGroupStyle}>
                        <input
                            type="number"
                            name="amount"
                            value={expenseData.amount}
                            onChange={handleInputChange}
                            required
                            style={inputStyle}
                            placeholder={isHindi ? 'उदाहरण: 500' : 'e.g., 500'}
                        />
                        {/* Voice Input Button for Amount */}
                        {isListening && listeningTo === 'amount' ? (
                            <button type="button" onClick={stopAmountVoiceInput} style={stopButtonStyle}>
                                <FaStop />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={startAmountVoiceInput}
                                style={micButtonStyle}
                                disabled={isListening}
                            >
                                <FaMicrophone />
                            </button>
                        )}
                    </div>

                    <label style={labelStyle}>{isHindi ? 'टिप्पणियाँ (Notes):' : 'Notes (Optional):'}</label>
                    <input
                        type="text"
                        name="notes"
                        value={expenseData.notes}
                        onChange={handleInputChange}
                        style={inputStyle}
                        placeholder={isHindi ? 'खरीदी गई वस्तु' : 'Item purchased'}
                    />

                    <button type="submit" style={submitButtonStyle}>
                        {isHindi ? 'खर्च रिकॉर्ड करें' : 'Record Expense'}
                    </button>

                    {message && <p style={messageStyle}>{message}</p>}
                </div>
            </form>
        </div>
    );
}

// --- Styles ---
const subCatContainerStyle = { padding: '20px', backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0, 0, 0, 0.05)' };
const gridContainerStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '20px', padding: '20px 0', borderBottom: '1px dashed #ccc', marginBottom: '20px' };
const subCatCardStyle = {
    backgroundColor: '#f9f9f9', borderRadius: '10px', padding: '15px',
    textAlign: 'center', cursor: 'pointer', border: '2px solid #e0e0e0',
    transition: 'all 0.2s', position: 'relative'
};
const subCatImageStyle = { width: '50px', height: '50px', objectFit: 'cover', borderRadius: '50%', marginBottom: '10px', border: '2px solid #ccc' };
const subCatTitleStyle = { margin: 0, fontSize: '14px', fontWeight: '500' };
const selectedCardStyle = { border: '2px solid #388e3c', backgroundColor: '#e8f5e9' };
const checkIconStyle = { position: 'absolute', top: '5px', right: '5px', color: '#388e3c', fontSize: '18px' };
const volumeSubIconStyle = { position: 'absolute', bottom: '5px', right: '5px', color: '#1976d2' };

const formSectionStyle = { display: 'grid', gap: '15px' };
const labelStyle = { fontWeight: 'bold', color: '#555', marginTop: '10px' };

const inputGroupStyle = { display: 'flex', alignItems: 'center', gap: '5px' };
const inputStyle = { padding: '10px', borderRadius: '5px', border: '1px solid #ccc', fontSize: '16px', flexGrow: 1 };
const micButtonStyle = { backgroundColor: '#01579b', color: 'white', padding: '10px', borderRadius: '5px', border: 'none', cursor: 'pointer' };
const stopButtonStyle = { backgroundColor: '#d32f2f', color: 'white', padding: '10px', borderRadius: '5px', border: 'none', cursor: 'pointer' };
const submitButtonStyle = { backgroundColor: '#01579b', color: 'white', padding: '12px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold', marginTop: '20px', transition: 'background-color 0.2s' };
const messageStyle = { textAlign: 'center', fontWeight: 'bold', marginTop: '15px' };

export default SubcategorySelect;