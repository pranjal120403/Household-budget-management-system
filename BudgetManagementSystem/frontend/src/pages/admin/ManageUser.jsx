import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";

function ManageUser() {
    const [users, setUsers] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [alert, setAlert] = useState(null); // ✅ custom alert
    const [searchTerm, setSearchTerm] = useState("");
    const [form, setForm] = useState({
        name: "",
        password: "",
        phoneNo: "",
        address: "",
        city: "",
        language: "",
        state: "",
        gender: "",
        subusers: [],
    });

    // Handle input change
    const handleChange = (e) => {
        const { name, value } = e.target;

        // 💡 NEW INPUT FILTER: Prevent minus sign in phoneNo input
        if (name === 'phoneNo' && value.startsWith('-')) {
            setForm((prev) => ({ ...prev, [name]: '' }));
        } else {
            setForm((prev) => ({ ...prev, [name]: value }));
        }
    };

    // Handle subuser changes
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

    // ✅ Form validation before saving
    const validateForm = () => {
        const { name, password, language, phoneNo } = form;

        if (!name.trim()) {
            showAlert("Name is required!", "error");
            return false;
        }

        if (!password.trim()) {
            showAlert("Password is required!", "error");
            return false;
        }
        // Password must be at least 8 characters
        if (password.trim().length < 8) {
            showAlert("Password must be at least 8 characters long!", "error");
            return false;
        }

        if (!language.trim()) {
            showAlert("Language is required!", "error");
            return false;
        }

        const trimmedPhoneNo = phoneNo.trim();

        if (!trimmedPhoneNo) {
            showAlert("Phone number is required!", "error");
            return false;
        }

        // 💡 UPDATED VALIDATION: Phone number must be exactly 10 digits and not contain a minus sign
        if (trimmedPhoneNo.includes('-') || !/^\d{10}$/.test(trimmedPhoneNo)) {
            showAlert("Phone number must be exactly 10 positive digits!", "error");
            return false;
        }

        return true;
    };

    // ✅ Save or update user
    const saveUser = async () => {
        if (!validateForm()) return; // validation check

        try {
            const payload = { ...form, subusers: form.subusers || [] };

            if (editingUser) {
                const id = editingUser.id || editingUser._id;
                await axios.put(`http://localhost:8080/api/users/${id}`, payload);
                showAlert("User updated successfully!", "success");
            } else {
                await axios.post("http://localhost:8080/api/users", payload);
                showAlert("User added successfully!", "success");
            }

            await fetchUsers();
            resetForm();
        } catch (err) {
            console.error("Error saving user:", err);
            showAlert("Failed to save user!", "error");
        }
    };

    const resetForm = () => {
        setForm({
            name: "",
            password: "",
            phoneNo: "",
            address: "",
            city: "",
            language: "",
            state: "",
            gender: "",
            subusers: [],
        });
        setEditingUser(null);
        setShowForm(false);
    };

    const fetchUsers = async () => {
        try {
            const res = await axios.get("http://localhost:8080/api/users");
            setUsers(res.data || []);
        } catch (err) {
            console.error("Error fetching users:", err);
        }
    };

    const deleteUser = async (user) => {
        try {
            const id = user.id || user._id;
            await axios.delete(`http://localhost:8080/api/users/${id}`);
            await fetchUsers();
            showAlert("User deleted successfully!", "success");
        } catch (err) {
            console.error("Error deleting user:", err);
            showAlert("Failed to delete user!", "error");
        }
    };

    const editUser = (user) => {
        setForm({
            ...user,
            subusers: user.subusers ? user.subusers.map((s) => ({ ...s })) : [],
        });
        setEditingUser(user);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // ✅ Alert display (auto-hide after 3 seconds)
    const showAlert = (message, type) => {
        setAlert({ message, type });
        setTimeout(() => setAlert(null), 3000);
    };

    // 💡 Filter the data based on the search term
    const filteredUsers = useMemo(() => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();

        if (!lowerCaseSearchTerm) {
            return users;
        }

        return users.filter((user) => {
            // Check main fields
            const matchesMainFields =
                user.name.toLowerCase().includes(lowerCaseSearchTerm) ||
                (user.city && user.city.toLowerCase().includes(lowerCaseSearchTerm)) ||
                (user.phoneNo && user.phoneNo.includes(lowerCaseSearchTerm));

            // Check subuser names
            const matchesSubusers =
                user.subusers &&
                user.subusers.some((sub) =>
                    sub.name.toLowerCase().includes(lowerCaseSearchTerm)
                );

            return matchesMainFields || matchesSubusers;
        });
    }, [users, searchTerm]);

    const columns = [
        { name: "Name", selector: (row) => row.name, sortable: true },
        { name: "City", selector: (row) => row.city },
        { name: "Phone", selector: (row) => row.phoneNo },
        {
            name: "Subusers",
            cell: (row) =>
                row.subusers && row.subusers.length > 0
                    ? row.subusers.map((s) => `${s.name} `).join(", ")
                    : "None",
        },
        {
            name: "Actions",
            cell: (row) => (
                <div style={{ display: "flex", gap: 8 }}>
                    <button
                        onClick={() => editUser(row)}
                        style={buttonStylePrimary}
                        title="Edit user"
                    >
                        Edit
                    </button>
                    <button
                        onClick={() => {
                            if (window.confirm("Delete this user?")) deleteUser(row);
                        }}
                        style={buttonStyleDanger}
                        title="Delete user"
                    >
                        Delete
                    </button>
                </div>
            ),
        },
    ];

    // 💡 Custom Header Component to add the search input
    const CustomHeader = useMemo(() => {
        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 0",
                    width: "100%",
                }}
            >
                <h2 style={{ margin: 0, color: "#1b5e20" }}>All Users</h2>
                <input
                    type="text"
                    placeholder="Search (name, city, phone, subuser...)"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={searchInputStyle}
                />
            </div>
        );
    }, [searchTerm]);

    return (
        <div
            style={{
                backgroundImage:
                    "url('https://images.unsplash.com/photo-1496307042754-b4aa456c4a2d?auto=format&fit=crop&w=1600&q=80')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                minHeight: "100vh",
                padding: 30,
            }}
        >
            <div
                style={{
                    maxWidth: 950,
                    margin: "auto",
                    backgroundColor: "rgba(255, 255, 255, 0.25)",
                    backdropFilter: "blur(12px)",
                    padding: 24,
                    borderRadius: 16,
                    boxShadow: "0 8px 32px rgba(31, 38, 135, 0.37)",
                    border: "1px solid rgba(255, 255, 255, 0.18)",
                    transition: "transform 300ms ease, box-shadow 300ms ease",
                }}
            >
                <h1 style={{ textAlign: "center", color: "#1b5e20", marginBottom: 8 }}>
                    User Management
                </h1>

                {/* ✅ Alert message */}
                {alert && (
                    <div
                        style={{
                            textAlign: "center",
                            padding: "10px",
                            borderRadius: 6,
                            marginBottom: 12,
                            color: alert.type === "success" ? "green" : "red",
                            background: "rgba(255,255,255,0.7)",
                            fontWeight: "bold",
                            transition: "opacity 0.3s ease",
                        }}
                    >
                        {alert.message}
                    </div>
                )}

                <div style={{ textAlign: "center", marginBottom: 18 }}>
                    <button
                        onClick={() => {
                            if (!showForm) {
                                resetForm();
                                setShowForm(true);
                            } else {
                                setShowForm(false);
                                setEditingUser(null);
                            }
                        }}
                        style={buttonStylePrimaryLarge}
                    >
                        {showForm ? "Close Form" : "+ Add User"}
                    </button>
                </div>

                {/* Animated Form */}
                <div
                    style={{
                        overflow: "hidden",
                        transition:
                            "max-height 350ms ease, opacity 350ms ease, transform 350ms ease",
                        maxHeight: showForm ? 1200 : 0,
                        opacity: showForm ? 1 : 0,
                        transform: showForm ? "translateY(0)" : "translateY(-6px)",
                    }}
                >
                    <div
                        style={{
                            backgroundColor: "rgba(255, 255, 255, 0.85)",
                            padding: 18,
                            borderRadius: 10,
                            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
                        }}
                    >
                        {[
                            { key: "name", label: "Name", type: "text" },
                            { key: "password", label: "Password", type: "password" },
                            { key: "phoneNo", label: "Phone No", type: "text" },
                            { key: "address", label: "Address", type: "text" },
                            { key: "city", label: "City", type: "text" },
                            { key: "language", label: "Language", type: "text" },
                            { key: "state", label: "State", type: "text" },
                        ].map((f) => (
                            <input
                                key={f.key}
                                name={f.key}
                                type={f.type}
                                placeholder={f.label}
                                value={form[f.key] || ""}
                                onChange={handleChange}
                                style={{
                                    width: "100%",
                                    padding: 10,
                                    margin: "6px 0",
                                    borderRadius: 6,
                                    border: "1px solid #ddd",
                                    outline: "none",
                                    transition: "box-shadow 200ms ease",
                                }}
                                onFocus={(e) =>
                                    (e.target.style.boxShadow = "0 3px 10px rgba(0,0,0,0.08)")
                                }
                                onBlur={(e) => (e.target.style.boxShadow = "none")}
                            />
                        ))}

                        <select
                            name="gender"
                            value={form.gender || ""}
                            onChange={handleChange}
                            style={{
                                width: "100%",
                                padding: 10,
                                margin: "6px 0",
                                borderRadius: 6,
                                border: "1px solid #ddd",
                                appearance: "none",
                            }}
                        >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>

                        {/* Subusers */}
                        <div style={{ marginTop: 12 }}>
                            <button onClick={addSubuserField} style={buttonStyleInfo}>
                                + Add Subuser
                            </button>
                            {(form.subusers || []).map((s, idx) => (
                                <div
                                    key={idx}
                                    style={{
                                        marginTop: 10,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 8,
                                        borderLeft: "3px solid #2196f3",
                                        paddingLeft: 10,
                                    }}
                                >
                                    <input
                                        placeholder="Subuser Name"
                                        value={s.name || ""}
                                        onChange={(e) =>
                                            handleSubuserChange(idx, "name", e.target.value)
                                        }
                                        style={{
                                            flex: 1,
                                            padding: 8,
                                            borderRadius: 6,
                                            border: "1px solid #ddd",
                                        }}
                                    />
                                    <input
                                        placeholder="Subuser Gender"
                                        value={s.gender || ""}
                                        onChange={(e) =>
                                            handleSubuserChange(idx, "gender", e.target.value)
                                        }
                                        style={{
                                            width: 140,
                                            padding: 8,
                                            borderRadius: 6,
                                            border: "1px solid #ddd",
                                        }}
                                    />
                                    <button
                                        onClick={() => removeSubuserField(idx)}
                                        style={buttonStyleDangerSmall}
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div style={{ marginTop: 16, textAlign: "right" }}>
                            <button onClick={saveUser} style={buttonStylePrimaryLarge}>
                                {editingUser ? "Update User" : "Save User"}
                            </button>
                        </div>
                    </div>
                </div>

                <div style={{ marginTop: 6 }}>
                    <DataTable
                        title={CustomHeader} // 💡 Using the custom header with search input
                        columns={columns}
                        data={filteredUsers} // 💡 Filtering the data displayed
                        pagination
                        highlightOnHover
                        striped
                        dense
                    />
                </div>
            </div>
        </div>
    );
}

/* ---------- Button Styles ---------- */
const baseBtn = {
    padding: "8px 12px",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
    transition: "all 0.2s ease",
};
const buttonStylePrimary = {
    ...baseBtn,
    backgroundColor: "#1976d2",
    color: "white",
};
const buttonStylePrimaryLarge = {
    ...baseBtn,
    backgroundColor: "#2e7d32", // Darker green for main actions
    color: "white",
    padding: "10px 18px",
};
const buttonStyleDanger = {
    ...baseBtn,
    backgroundColor: "#d32f2f",
    color: "white",
};
const buttonStyleDangerSmall = {
    ...baseBtn,
    backgroundColor: "#f44336",
    color: "white",
    padding: "6px 8px",
};
const buttonStyleInfo = {
    ...baseBtn,
    backgroundColor: "#0288d1",
    color: "white",
    padding: "8px 12px",
};

// 💡 NEW STYLE for the search input
const searchInputStyle = {
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid #ccc",
    width: "300px",
    fontSize: "14px",
    transition: "border-color 0.2s ease",
};

export default ManageUser;