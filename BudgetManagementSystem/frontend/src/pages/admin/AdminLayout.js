import React from 'react';
import { Outlet, Link } from 'react-router-dom';
// FIX: Removed FaUsers and FaTag to clear the 'defined but never used' warning.
import { FaCrown } from 'react-icons/fa';

const AdminLayout = () => {

    return (
        <div style={{ padding: '20px', backgroundColor: '#f0f4f8', minHeight: '90vh' }}>
            <h1 style={{ color: '#2e7d32', textAlign: 'center', marginBottom: '30px' }}>
                <FaCrown style={{ marginRight: '10px' }} /> Admin Panel
            </h1>

            {/* Simple navigation links to the management pages */}
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                <Link to="/admin" style={{ margin: '0 15px', textDecoration: 'none', color: '#1976d2' }}>Dashboard</Link>
                <Link to="/admin/manage-users" style={{ margin: '0 15px', textDecoration: 'none', color: '#1976d2' }}>Manage Users</Link>
                <Link to="/admin/categories" style={{ margin: '0 15px', textDecoration: 'none', color: '#1976d2' }}>Manage Categories</Link>
            </div>

            {/* Outlet renders the current nested route */}
            <Outlet />
        </div>
    );
};

export default AdminLayout;