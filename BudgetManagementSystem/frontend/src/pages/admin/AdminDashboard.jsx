import React from "react";
import { FaTachometerAlt, FaUsers, FaChartLine } from 'react-icons/fa';

// --- Admin Dashboard Component (No Auth Required) ---
function AdminDashboard() {
    const dashboardStyle = {
        padding: '40px',
        textAlign: 'center',
        backgroundColor: '#f5f5f5',
        minHeight: '80vh',
        fontFamily: 'Arial, sans-serif',
    };
    const cardStyle = {
        backgroundColor: 'white',
        border: '1px solid #ddd',
        borderRadius: '10px',
        padding: '20px',
        margin: '15px',
        boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
        flex: '1',
        minWidth: '250px',
    };
    const containerStyle = {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        marginTop: '30px',
    };

    return (
        <div style={dashboardStyle}>
            <h2 style={{ color: '#333' }}>
                <FaTachometerAlt style={{ marginRight: '10px' }} color="#007bff" />
                Admin Panel Dashboard
            </h2>
            <p style={{ color: '#555' }}>Welcome to the non-authenticated Admin View.</p>

            <div style={containerStyle}>

                {/* Dashboard Card 1: Users */}
                <div style={cardStyle}>
                    <FaUsers size={40} color="#28a745" />
                    <h3 style={{ margin: '10px 0' }}>User Management</h3>
                    <p>Total Registered Users: **452**</p>
                    <button style={{ padding: '8px 15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>View Details</button>
                </div>

                {/* Dashboard Card 2: Metrics */}
                <div style={cardStyle}>
                    <FaChartLine size={40} color="#ffc107" />
                    <h3 style={{ margin: '10px 0' }}>System Metrics</h3>
                    <p>Login Attempts (24h): **120**</p>
                    <button style={{ padding: '8px 15px', backgroundColor: '#ffc107', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>View Reports</button>
                </div>

                {/* Dashboard Card 3: Settings */}
                <div style={cardStyle}>
                    <FaTachometerAlt size={40} color="#17a2b8" />
                    <h3 style={{ margin: '10px 0' }}>Settings & Logs</h3>
                    <p>Last Activity: **1 minute ago**</p>
                    <button style={{ padding: '8px 15px', backgroundColor: '#17a2b8', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Check Logs</button>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;