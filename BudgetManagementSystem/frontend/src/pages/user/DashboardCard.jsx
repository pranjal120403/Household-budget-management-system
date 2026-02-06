// src/components/user/DashboardCard.jsx or src/pages/user/DashboardCard.jsx

import React from 'react';
import { FaVolumeUp } from 'react-icons/fa';

// TTS Utility Function (Assuming it's imported or defined elsewhere,
// but for a clean component, we'll assume it's passed or available globally,
// or we can remove the TTS logic from here to keep it simple.
// For now, let's keep the core structure and simple styles.)

// Re-using the card style from UserDashboard.js for consistency
const cardStyle = {
    backgroundColor: 'white',
    padding: '30px',
    borderRadius: '12px',
    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.15)',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '150px',
};

const iconStyle = (color) => ({
    color: color,
    marginBottom: '10px',
});

const titleStyle = {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#01579b',
    margin: '10px 0 5px 0',
};

function DashboardCard({ title, description, icon: Icon, iconColor, onClick }) {
    // Add hover effect logic here if needed, or rely on external CSS/styling library

    // NOTE: If you want TTS functionality, you'll need to pass the speakPrompt 
    // function and a corresponding handleMouseEnter/handleMouseLeave logic to this component.

    return (
        <div
            style={cardStyle}
            onClick={onClick}
        >
            {/* The icon is passed as a component (e.g., FaMoneyBillWave) */}
            <Icon size={40} style={iconStyle(iconColor)} />

            <h3 style={titleStyle}>{title}</h3>

            <p style={{ color: '#555', fontSize: '14px', margin: 0 }}>
                {description}
            </p>
            {/* Optional TTS Indicator */}
            <FaVolumeUp size={15} color="#01579b" style={{ marginTop: '10px', opacity: 0.7 }} />
        </div>
    );
}

export default DashboardCard;