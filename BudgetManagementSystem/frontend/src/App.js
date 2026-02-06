import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';

// Admin Imports (Assumed paths)
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard'; // Assuming AdminDashboard is a component
import ManageUser from './pages/admin/ManageUser';
import ManageCategories from './pages/admin/ManageCategories';
import ManageSubcategories from './pages/admin/ManageSubcategories';

// User Imports

import UserLogin from './pages/user/UserLogin';
import UserRegister from './pages/user/UserRegister';
import UserDashboard from './pages/user/UserDashboard';
import UserLandingPage from './pages/user/UserLandingPage';
import SetBudget from './pages/user/SetBudget'; // Your component
import RecordExpense from './pages/user/RecordExpense';

// --- Private Route Component (Enforces Login) ---
const PrivateRoute = ({ isLoggedIn, children }) => {
  return isLoggedIn ? children : <Navigate to="/" replace />;
};

function App() {
  // ⭐ UPDATED STATE: Stores the full user object (or null) ⭐
  const [currentUser, setCurrentUser] = useState(null);

  // Function to update login state upon successful authentication
  const handleLogin = (user) => setCurrentUser(user);

  // Function to handle logout and clear user state
  const handleLogout = () => setCurrentUser(null);

  const isUserLoggedIn = !!currentUser;

  return (
    <Router>
      <Routes>
        {/* 1. Public Routes */}
        <Route path="/" element={<UserLandingPage />} />
        <Route path="/user/login" element={<UserLogin onLogin={handleLogin} />} />
        <Route path="/user/register" element={<UserRegister />} />

        {/* 2. Protected User Dashboard Route */}
        <Route path="/user/dashboard" element={
          <PrivateRoute isLoggedIn={isUserLoggedIn}>
            {/* ⭐ PASS currentUser AND handleLogout TO UserDashboard ⭐ */}
            <UserDashboard currentUser={currentUser} handleLogout={handleLogout} />
          </PrivateRoute>
        } />

        {/* ⭐ 3. Protected Route for Set Budget ⭐ */}
        <Route path="/user/budget/set" element={
          <PrivateRoute isLoggedIn={isUserLoggedIn}>
            {/* ⭐ PASS currentUser TO SetBudget (THIS IS CRITICAL) ⭐ */}
            <SetBudget currentUser={currentUser} />
          </PrivateRoute>
        } />


        {/* ⭐ 4. Protected Route for Add Expense ⭐ */}
        <Route path="/user/transaction/add" element={
          <PrivateRoute isLoggedIn={isUserLoggedIn}>
            {/* You will pass currentUser here to get language/ID */}
            <RecordExpense currentUser={currentUser} />
          </PrivateRoute>
        } />

        {/* 4. Admin Nested Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="manage-users" element={<ManageUser />} />
          <Route path="categories" element={<ManageCategories />} />
          <Route
            path="categories/:categoryId/subcategories"
            element={<ManageSubcategories />}
          />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;