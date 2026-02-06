import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { FaPlus, FaEdit, FaTrash, FaImage, FaSave, FaTimes } from 'react-icons/fa';

const BACKEND_BASE_URL = "http://localhost:8080/api/admin";
// Define the Root URL for image access
const IMAGE_ROOT_URL = "http://localhost:8080";

function ManageSubcategories() {
    const { categoryId } = useParams();
    const parentCategoryId = categoryId ? parseInt(categoryId) : null;

    const [subcategories, setSubcategories] = useState([]);
    const [categoryName, setCategoryName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editSubcategory, setEditSubcategory] = useState(null);

    // Form State
    const [formSubcategoryName, setFormSubcategoryName] = useState('');
    const [formSubcategoryImage, setFormSubcategoryImage] = useState(null);

    // State to hold the full Image URL for preview/display
    const [currentImageUrl, setCurrentImageUrl] = useState(''); // 🔥 CHANGED NAME: From currentBase64

    // --- API & Data Fetching ---
    const fetchSubcategories = useCallback(async () => {
        if (!parentCategoryId) {
            setLoading(false);
            setError("Invalid Category ID provided in the URL.");
            return;
        }

        setLoading(true);
        setError(null);
        try {
            // 🔥 FIX 1: Corrected GET URL to match the backend route: /api/admin/categories/{id}/subcategories
            const response = await axios.get(
                `${BACKEND_BASE_URL}/categories/${parentCategoryId}/subcategories`
            );
            setSubcategories(response.data);

            // Fetch category name
            const catResponse = await axios.get(`${BACKEND_BASE_URL}/categories/${parentCategoryId}`);
            setCategoryName(catResponse.data.name);

        } catch (err) {
            console.error("Failed to fetch subcategories:", err);
            setError(`Failed to load data. Check backend SubcategoryController URL and status. Error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, [parentCategoryId]);

    useEffect(() => {
        fetchSubcategories();
    }, [fetchSubcategories]);

    // --- Modal Management ---
    const openAddModal = () => {
        setEditSubcategory(null);
        setFormSubcategoryName('');
        setFormSubcategoryImage(null);
        setCurrentImageUrl(''); // Use URL state
        setIsModalOpen(true);
    };

    const openEditModal = (subcategory) => {
        setEditSubcategory(subcategory);
        setFormSubcategoryName(subcategory.name);
        // 🔥 FIX 2: Construct the full URL for display using the path (imageBase64)
        setCurrentImageUrl(subcategory.imageBase64 ? `${IMAGE_ROOT_URL}${subcategory.imageBase64}` : '');
        setFormSubcategoryImage(null);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditSubcategory(null);
        // Clean up temporary blob URL if used
        if (currentImageUrl.startsWith('blob:')) {
            URL.revokeObjectURL(currentImageUrl);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setFormSubcategoryImage(file);

        if (file) {
            // Create temporary object URL for local preview
            const localUrl = URL.createObjectURL(file);
            setCurrentImageUrl(localUrl);
        } else {
            // Fallback to the existing image URL path if selection is cleared
            setCurrentImageUrl(editSubcategory && editSubcategory.imageBase64
                ? `${IMAGE_ROOT_URL}${editSubcategory.imageBase64}`
                : '');
        }
    };

    // --- Submission Handler ---
    const handleSubmitSubcategory = async (e) => {
        e.preventDefault();

        const formData = new FormData();
        // The categoryId is passed as a URL parameter, not in the FormData body here (backend handles association)
        formData.append('name', formSubcategoryName);

        if (formSubcategoryImage) {
            formData.append('imageFile', formSubcategoryImage);
        }

        try {
            // Define the base URL using the category ID
            const baseUrl = `${BACKEND_BASE_URL}/categories/${parentCategoryId}/subcategories`;

            if (editSubcategory) {
                // 🔥 FIX 3a: PUT URL must include categoryId AND subcategoryId
                await axios.put(`${baseUrl}/${editSubcategory.id}`, formData);
            } else {
                // 🔥 FIX 3b: POST URL must include categoryId
                await axios.post(baseUrl, formData);
            }
            closeModal();
            fetchSubcategories();
        } catch (err) {
            console.error("Failed to save subcategory:", err.response ? err.response.data : err.message);
            alert(`Failed to save subcategory: ${err.message}. Check console for details.`);
        }
    };

    // --- Delete Handler ---
    const handleDeleteSubcategory = async (id) => {
        if (window.confirm("Are you sure you want to delete this subcategory?")) {
            try {
                // The backend uses /api/admin/categories/{categoryId}/subcategories/{subcategoryId} 
                // We can simplify this by routing directly to the subcategory delete endpoint
                await axios.delete(`${BACKEND_BASE_URL}/subcategories/${id}`);
                fetchSubcategories();
            } catch (err) {
                console.error("Failed to delete subcategory:", err);
                alert(`Failed to delete subcategory: ${err.message}.`);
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
                    <th style={styles.th}>Actions</th>
                </tr>
            </thead>
            <tbody>
                {subcategories.map((sub) => (
                    <tr key={sub.id}>
                        <td style={styles.td}>{sub.id}</td>
                        <td style={styles.td}>
                            {/* 🔥 FIX 4: Use the IMAGE_ROOT_URL + imageBase64 path */}
                            {sub.imageBase64 ? (
                                <img
                                    src={`${IMAGE_ROOT_URL}${sub.imageBase64}`}
                                    alt={sub.name}
                                    style={styles.image}
                                />
                            ) : (
                                <FaImage size={24} color="#ccc" />
                            )}
                        </td>
                        <td style={styles.td}>{sub.name}</td>
                        <td style={styles.td}>
                            <button onClick={() => openEditModal(sub)} style={styles.actionButton}>
                                <FaEdit />
                            </button>
                            <button onClick={() => handleDeleteSubcategory(sub.id)} style={{ ...styles.actionButton, backgroundColor: '#dc3545' }}>
                                <FaTrash />
                            </button>
                        </td>
                    </tr>
                ))}
                {subcategories.length === 0 && (
                    <tr>
                        <td colSpan="4" style={styles.td}>No subcategories found for this category.</td>
                    </tr>
                )}
            </tbody>
        </table>
    );

    // --- Loading and Error States ---
    if (loading) return <div style={styles.container}>Loading subcategories...</div>;
    if (error) return <div style={{ ...styles.container, color: 'red' }}>Error: {error}</div>;

    // --- Main Render ---
    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <Link to="/admin/categories" style={{ marginRight: '15px', textDecoration: 'none', color: '#007bff' }}>
                    &larr; Back to Categories
                </Link>
                <h2 style={styles.title}>Subcategories for: {categoryName || `ID ${parentCategoryId}`}</h2>
                <button onClick={openAddModal} style={styles.addButton}>
                    <FaPlus style={{ marginRight: '8px' }} /> Add New Subcategory
                </button>
            </div>

            {renderTable()}

            {/* Add/Edit Subcategory Modal */}
            {isModalOpen && (
                <div style={styles.modalBackdrop}>
                    <form onSubmit={handleSubmitSubcategory} style={styles.modalContent}>
                        <h3 style={styles.modalTitle}>
                            {editSubcategory ? 'Edit Subcategory' : 'Add New Subcategory'}
                        </h3>

                        <label style={styles.formLabel}>Name:</label>
                        <input
                            type="text"
                            value={formSubcategoryName}
                            onChange={(e) => setFormSubcategoryName(e.target.value)}
                            required
                            style={styles.formInput}
                        />

                        <label style={styles.formLabel}>Image:</label>
                        <input
                            type="file"
                            onChange={handleFileChange}
                            // Required only if it's a new subcategory OR if an existing subcategory lacks an image
                            required={!editSubcategory || (editSubcategory && !editSubcategory.imageBase64)}
                            style={styles.formInput}
                        />

                        {/* Current Image Preview */}
                        {currentImageUrl && (
                            <div style={styles.imagePreview}>
                                <img
                                    src={currentImageUrl} // Use the state variable for preview
                                    alt="Preview"
                                    style={styles.imagePreviewThumb}
                                />
                                <p style={{ marginTop: '5px', fontSize: '12px' }}>
                                    {editSubcategory ? 'Current/New Image' : 'Selected Image'}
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

export default ManageSubcategories;