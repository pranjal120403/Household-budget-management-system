import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FaPlus, FaEdit, FaTrash, FaImage, FaSave, FaTimes } from 'react-icons/fa';

const BACKEND_BASE_URL = "http://localhost:8080/api/admin";
const IMAGE_ROOT_URL = "http://localhost:8080";

function ManageCategories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editCategory, setEditCategory] = useState(null);

    const [formCategoryName, setFormCategoryName] = useState('');
    const [formCategoryImage, setFormCategoryImage] = useState(null);

    const [currentImageUrl, setCurrentImageUrl] = useState('');

    // --- API & Data Fetching ---
    const fetchCategories = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${BACKEND_BASE_URL}/categories`);
            setCategories(response.data);
        } catch (err) {
            console.error("Failed to fetch categories:", err);
            setError("Failed to fetch categories: Check backend server status and CORS.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    // --- Modal Management ---
    const openAddModal = () => {
        setEditCategory(null);
        setFormCategoryName('');
        setFormCategoryImage(null);
        setCurrentImageUrl('');
        setIsModalOpen(true);
    };

    const openEditModal = (category) => {
        setEditCategory(category);
        setFormCategoryName(category.name);
        setCurrentImageUrl(category.imageBase64 ? `${IMAGE_ROOT_URL}${category.imageBase64}` : '');
        setFormCategoryImage(null);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditCategory(null);
        if (currentImageUrl.startsWith('blob:')) {
            URL.revokeObjectURL(currentImageUrl);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setFormCategoryImage(file);

        if (file) {
            const localUrl = URL.createObjectURL(file);
            setCurrentImageUrl(localUrl);
        } else {
            setCurrentImageUrl(editCategory && editCategory.imageBase64 ? `${IMAGE_ROOT_URL}${editCategory.imageBase64}` : '');
        }
    };

    // --- Submission Handler ---
    const handleSubmitCategory = async (e) => {
        e.preventDefault();

        const formData = new FormData();
        formData.append('name', formCategoryName);
        if (formCategoryImage) {
            formData.append('imageFile', formCategoryImage);
        }

        try {
            const url = editCategory
                ? `${BACKEND_BASE_URL}/categories/${editCategory.id}`
                : `${BACKEND_BASE_URL}/categories`;

            if (editCategory) {
                await axios.put(url, formData);
            } else {
                await axios.post(url, formData);
            }
            closeModal();
            fetchCategories();
        } catch (err) {
            console.error("Failed to save category:", err.response ? err.response.data : err.message);
            alert(`Failed to save category: ${err.message}. Check console for details.`);
        }
    };

    // --- Delete Handler ---
    const handleDeleteCategory = async (id) => {
        if (window.confirm("Are you sure you want to delete this category?")) {
            try {
                await axios.delete(`${BACKEND_BASE_URL}/categories/${id}`);
                fetchCategories();
            } catch (err) {
                console.error("Failed to delete category:", err);
                alert(`Failed to delete category: ${err.message}.`);
            }
        }
    };

    // --- Render Table ---
    const renderTable = () => (
        <table style={styles.table}>
            <thead>
                <tr>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>Image</th>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Subcategories</th>
                    <th style={styles.th}>Actions</th>
                </tr>
            </thead>
            <tbody>
                {categories.map((category) => (
                    <tr key={category.id}>
                        <td style={styles.td}>{category.id}</td>
                        <td style={styles.td}>
                            {category.imageBase64 ? (
                                <img
                                    src={`${IMAGE_ROOT_URL}${category.imageBase64}`}
                                    alt={category.name}
                                    style={styles.image}
                                />
                            ) : (
                                <FaImage size={24} color="#ccc" />
                            )}
                        </td>
                        <td style={styles.td}>{category.name}</td>
                        <td style={styles.td}>
                            {/* 🔥 CRITICAL FIX: Ensure category.id is available and defaults to 0 if null/undefined */}
                            <Link
                                to={`/admin/categories/${category.id || 0}/subcategories`}
                                style={styles.link}
                            >
                                View ({category.subcategories ? category.subcategories.length : 0})
                            </Link>
                        </td>
                        <td style={styles.td}>
                            <button onClick={() => openEditModal(category)} style={styles.actionButton}>
                                <FaEdit />
                            </button>
                            <button onClick={() => handleDeleteCategory(category.id)} style={{ ...styles.actionButton, backgroundColor: '#dc3545' }}>
                                <FaTrash />
                            </button>
                        </td>
                    </tr>
                ))}
                {categories.length === 0 && (
                    <tr>
                        <td colSpan="5" style={styles.td}>No categories found.</td>
                    </tr>
                )}
            </tbody>
        </table>
    );

    if (loading) return <div style={styles.container}>Loading...</div>;
    if (error) return <div style={{ ...styles.container, color: 'red' }}>Error: {error}</div>;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.title}>Manage Categories</h2>
                <button onClick={openAddModal} style={styles.addButton}>
                    <FaPlus style={{ marginRight: '8px' }} /> Add New Category
                </button>
            </div>

            {renderTable()}

            {isModalOpen && (
                <div style={styles.modalBackdrop}>
                    <form onSubmit={handleSubmitCategory} style={styles.modalContent}>
                        <h3 style={styles.modalTitle}>
                            {editCategory ? 'Edit Category' : 'Add New Category'}
                        </h3>

                        <label style={styles.formLabel}>Name:</label>
                        <input
                            type="text"
                            value={formCategoryName}
                            onChange={(e) => setFormCategoryName(e.target.value)}
                            required
                            style={styles.formInput}
                        />

                        <label style={styles.formLabel}>Image:</label>
                        <input
                            type="file"
                            onChange={handleFileChange}
                            required={!editCategory || (editCategory && !editCategory.imageBase64)}
                            style={styles.formInput}
                        />

                        {currentImageUrl && (
                            <div style={styles.imagePreview}>
                                <img
                                    src={currentImageUrl}
                                    alt="Preview"
                                    style={styles.imagePreviewThumb}
                                />
                                <p style={{ marginTop: '5px', fontSize: '12px' }}>
                                    {editCategory ? 'Current/New Image' : 'Selected Image'}
                                </p>
                            </div>
                        )}

                        <div style={styles.modalActions}>
                            <button type="submit" style={styles.submitButton}>
                                <FaSave style={{ marginRight: '8px' }} /> Save
                            </button>
                            <button type="button" onClick={closeModal} style={{ ...styles.submitButton, backgroundColor: '#6c757d' }}>
                                <FaTimes style={{ marginRight: '8px' }} /> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

// --- Styles Object ---
const styles = {
    container: { padding: '20px', fontFamily: 'Arial, sans-serif' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
    title: { margin: 0 },
    addButton: { padding: '10px 15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center' },
    table: { width: '100%', borderCollapse: 'collapse', marginTop: '10px' },
    th: { border: '1px solid #ddd', padding: '12px', textAlign: 'left', backgroundColor: '#f2f2f2' },
    td: { border: '1px solid #ddd', padding: '12px', textAlign: 'left', verticalAlign: 'middle' },
    image: { width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' },
    actionButton: { margin: '0 5px', padding: '8px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer' },
    link: { color: '#007bff', textDecoration: 'none' },

    // Modal Styles
    modalBackdrop: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { backgroundColor: 'white', padding: '30px', borderRadius: '8px', width: '400px', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)' },
    modalTitle: { marginTop: 0, marginBottom: '20px' },
    formLabel: { display: 'block', marginBottom: '5px', fontWeight: 'bold' },
    formInput: { width: '100%', padding: '10px', marginBottom: '15px', border: '1px solid #ccc', borderRadius: '4px', boxSizing: 'border-box' },
    submitButton: { padding: '10px 15px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginRight: '10px', display: 'inline-flex', alignItems: 'center' },
    modalActions: { marginTop: '20px', display: 'flex', justifyContent: 'flex-end' },

    // Preview Styles
    imagePreview: { marginTop: '15px', marginBottom: '15px', textAlign: 'center' },
    imagePreviewThumb: { width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #eee' }
};

export default ManageCategories;