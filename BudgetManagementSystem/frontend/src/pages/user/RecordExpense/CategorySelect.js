// src/pages/user/RecordExpense/CategorySelect.js

import React from 'react';
import { FaVolumeUp } from 'react-icons/fa';

// Component receives categories, onSelectCategory, and voice props
function CategorySelect({ categories, onSelectCategory, isHindi, speakPrompt, stopSpeaking, currentLangCode }) {

    // Helper to generate the voice prompt text based on language
    const getPrompt = (categoryName) => {
        if (isHindi) {
            return `श्रेणी: ${categoryName}। खर्च रिकॉर्ड करने के लिए क्लिक करें।`;
        }
        return `Category: ${categoryName}. Click to record expense.`;
    };

    // Handler to speak the prompt when the mouse enters the card
    const handleMouseEnter = (category) => {
        const name = isHindi ? category.hi_name : category.name;
        // 🚨 CRITICAL: Call speakPrompt here
        speakPrompt(getPrompt(name), currentLangCode);
    };

    return (
        <div style={gridContainerStyle}>
            {categories.map(category => (
                <div
                    key={category.id}
                    style={categoryCardStyle}
                    onClick={() => onSelectCategory(category)}
                    // 🚨 CRITICAL: Attach voice handlers to the card
                    onMouseEnter={() => handleMouseEnter(category)}
                    onMouseLeave={stopSpeaking}
                >
                    <img src={category.imageUrl} alt={isHindi ? category.hi_name : category.name} style={imageStyle} />
                    <h4 style={titleStyle}>{isHindi ? category.hi_name : category.name}</h4>
                    {/* Visual cue for voice */}
                    <FaVolumeUp size={15} style={volumeIconStyle} />
                </div>
            ))}
        </div>
    );
}

// --- Styles (Ensure these are defined) ---
const gridContainerStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '30px', padding: '10px', };
const categoryCardStyle = {
    backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px',
    textAlign: 'center', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0, 0, 0, 0.1)',
    transition: 'transform 0.2s, box-shadow 0.2s', position: 'relative'
};
const imageStyle = { width: '80px', height: '80px', objectFit: 'cover', borderRadius: '50%', marginBottom: '15px', border: '3px solid #01579b' };
const titleStyle = { margin: 0, color: '#333' };
const volumeIconStyle = { position: 'absolute', top: '10px', right: '10px', color: '#1976d2' };

export default CategorySelect;