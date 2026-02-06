// src/pages/user/RecordExpense.js

import React, { useState } from 'react';
import { FaMoneyBillWave, FaArrowLeft } from 'react-icons/fa';

// Corrected import paths based on standard React structure
import { DUMMY_CATEGORIES, getSubcategories } from '../../utils/dummyData';
import { speakPrompt, stopSpeaking, getLangCode } from '../../utils/VoiceUtils';

// Imported child components
import CategorySelect from './RecordExpense/CategorySelect';
import SubcategorySelect from './RecordExpense/SubcategorySelect';

// --- Main Component ---

function RecordExpense({ currentUser }) {
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [subcategories, setSubcategories] = useState([]);

    const currentLangCode = getLangCode(currentUser?.language);
    const isHindi = currentLangCode === 'hi-IN';

    const handleCategorySelect = (category) => {
        const subCatList = getSubcategories(category.id);

        setSelectedCategory(category);
        setSubcategories(subCatList);
    };

    const handleBack = () => {
        setSelectedCategory(null);
        setSubcategories([]);
    };

    // Voice props bundle to pass down
    const voiceProps = {
        speakPrompt,
        stopSpeaking,
        currentLangCode,
        isHindi,
    };

    return (
        <div style={containerStyle}>
            <header style={headerStyle}>
                {selectedCategory && (
                    <button onClick={handleBack} style={backButtonStyle}>
                        <FaArrowLeft style={{ marginRight: '8px' }} />
                        {isHindi ? 'पीछे' : 'Back'}
                    </button>
                )}
                <h2 style={headerTitleStyle}>
                    <FaMoneyBillWave style={{ marginRight: '10px' }} />
                    {isHindi ? 'खर्च रिकॉर्ड करें' : 'Record Expense'}
                </h2>
                <div style={{ width: '80px' }}> {/* Spacer for alignment */}</div>
            </header>

            {!selectedCategory ? (
                <CategorySelect
                    categories={DUMMY_CATEGORIES}
                    onSelectCategory={handleCategorySelect}
                    {...voiceProps}
                />
            ) : (
                <SubcategorySelect
                    category={selectedCategory}
                    subcategories={subcategories}
                    currentUser={currentUser}
                    {...voiceProps}
                />
            )}
        </div>
    );
}

// --- Styles ---
const containerStyle = { maxWidth: '1000px', margin: '50px auto', padding: '30px', backgroundColor: '#f4f7f9', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)', };
const headerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px', paddingBottom: '10px', borderBottom: '3px solid #01579b', };
const headerTitleStyle = { color: '#01579b', margin: 0, flexGrow: 1, textAlign: 'center' };
const backButtonStyle = {
    backgroundColor: '#01579b', color: 'white', padding: '8px 15px', borderRadius: '8px', border: 'none',
    cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', transition: 'background-color 0.2s',
};

export default RecordExpense;