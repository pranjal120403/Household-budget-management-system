// UserDashboard.js

import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FaUser,
    FaThList,
    FaMoneyBillWave,
    FaMicrophone,
    FaSignOutAlt,
    FaChartLine,
    FaWallet
} from 'react-icons/fa';
// ⭐ FIX: IMPORT THE NEW COMPONENT ⭐
import DashboardCard from './DashboardCard';

// Helper function for localization
const getLangCode = (languageName) => {
    return languageName?.toLowerCase() === 'hindi' ? 'hi-IN' : 'en-US';
};

// ⭐ NOW RECEIVING handleLogout PROP ⭐
function UserDashboard({ currentUser, handleLogout }) {
    const navigate = useNavigate();

    // Simple check to ensure currentUser is available
    if (!currentUser) {
        navigate('/user/login');
        return null;
    }

    const currentLangCode = getLangCode(currentUser.language);
    const userName = currentUser.name || 'User';

    // Simplified translation lookup for display texts
    const getTranslation = (key) => {
        const translations = {
            'greeting': { 'en-US': `Welcome, ${userName}!`, 'hi-IN': `नमस्ते, ${userName}!`, },
            'dashboard': { 'en-US': 'User Dashboard', 'hi-IN': 'उपयोगकर्ता डैशबोर्ड', },
            'budget': { 'en-US': 'Set Budget', 'hi-IN': 'बजट निर्धारित करें', },
            'transactions': { 'en-US': 'View Transactions', 'hi-IN': 'लेन-देन देखें', },
            'mic_expense': { 'en-US': 'Record Expense (Voice)', 'hi-IN': 'खर्च रिकॉर्ड करें (वॉयस)', },
            'reports': { 'en-US': 'Financial Reports', 'hi-IN': 'वित्तीय रिपोर्ट', },
            'budget_desc': { 'en-US': 'Create or modify your spending limits.', 'hi-IN': 'अपनी खर्च सीमाएं बनाएं या बदलें।', },
            'transactions_desc': { 'en-US': 'Review your past spending and earnings.', 'hi-IN': 'अपने पिछले खर्च और कमाई की समीक्षा करें।', },
            'mic_expense_desc': { 'en-US': 'Use voice command to quickly log a new expense.', 'hi-IN': 'नए खर्च को तुरंत लॉग करने के लिए वॉयस कमांड का उपयोग करें।', },
            'reports_desc': { 'en-US': 'Analyze your spending habits.', 'hi-IN': 'अपने खर्च की आदतों का विश्लेषण करें।', },
        };
        return translations[key]?.[currentLangCode] || translations[key]?.['en-US'] || '';
    };

    return (
        <div style={containerStyle}>
            <header style={headerStyle}>
                <h2 style={{ color: '#01579b', margin: 0 }}>
                    <FaWallet style={{ marginRight: '10px' }} />
                    {getTranslation('dashboard')}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <p style={welcomeMessageStyle}>
                        {getTranslation('greeting')}
                    </p>
                    <button style={logoutButtonStyle} onClick={handleLogout}>
                        <FaSignOutAlt style={{ marginRight: '5px' }} />
                        Logout
                    </button>
                </div>
            </header>

            <div style={gridContainerStyle}>
                {/* 1. Set Budget Card */}
                <DashboardCard
                    title={getTranslation('budget')}
                    description={getTranslation('budget_desc')}
                    icon={FaMoneyBillWave}
                    iconColor="#388e3c"
                    onClick={() => navigate('/user/budget/set')}
                />

                {/* 2. View Transactions Card */}
                <DashboardCard
                    title={getTranslation('transactions')}
                    description={getTranslation('transactions_desc')}
                    icon={FaThList}
                    iconColor="#fbc02d"
                    onClick={() => console.log("Navigate to Transactions")} // Placeholder
                />

                {/* 3. Record Expense Card */}
                <DashboardCard
                    title={getTranslation('mic_expense')}
                    description={getTranslation('mic_expense_desc')}
                    icon={FaMicrophone}
                    iconColor="#d32f2f"
                    onClick={() => navigate('/user/transaction/add')} // Placeholder
                />

                {/* 4. Financial Reports Card */}
                <DashboardCard
                    title={getTranslation('reports')}
                    description={getTranslation('reports_desc')}
                    icon={FaChartLine}
                    iconColor="#1976d2"
                    onClick={() => console.log("Navigate to Reports")} // Placeholder
                />
            </div>
        </div>
    );
}

// --- Styles (using inline styles for completeness) ---

const containerStyle = { maxWidth: '1000px', margin: '50px auto', padding: '30px', backgroundColor: '#f4f7f9', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)', };
const headerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px', paddingBottom: '10px', borderBottom: '3px solid #01579b', };
const welcomeMessageStyle = { color: '#333', fontSize: '18px', fontWeight: '500', margin: '0 20px 0 0', };
const logoutButtonStyle = { backgroundColor: '#d32f2f', color: 'white', padding: '8px 15px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', transition: 'background-color 0.2s', };
const gridContainerStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '25px', padding: '10px', };
// NOTE: The original cardStyle is now defined inside DashboardCard.jsx, but 
// a local definition isn't strictly necessary here anymore.

export default UserDashboard;