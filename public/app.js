document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const form = document.getElementById('profileForm');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const bioInput = document.getElementById('bio');
    const imageInput = document.getElementById('imageInput');
    const dropzone = document.getElementById('dropzone');
    const dropzoneContent = document.getElementById('dropzoneContent');
    const previewContainer = document.getElementById('previewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const removeImageBtn = document.getElementById('removeImageBtn');
    const submitBtn = document.getElementById('submitBtn');
    const usersList = document.getElementById('usersList');
    const toastContainer = document.getElementById('toastContainer');

    // Error elements
    const nameError = document.getElementById('nameError');
    const emailError = document.getElementById('emailError');
    const imageError = document.getElementById('imageError');

    // Load initial users
    fetchUsers();

    // --- Drag and Drop Logic ---
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, () => dropzone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, () => dropzone.classList.remove('dragover'), false);
    });

    dropzone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length) {
            imageInput.files = files;
            handleFileSelect(files[0]);
        }
    });

    imageInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFileSelect(e.target.files[0]);
        }
    });

    function handleFileSelect(file) {
        // Validate MIME type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            showError(imageError, 'Invalid file type. Please upload a JPEG, PNG, WEBP, or GIF.');
            resetImageInput();
            return;
        }

        // Validate File Size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            showError(imageError, 'File size exceeds the 5MB limit.');
            resetImageInput();
            return;
        }

        // Hide error message
        clearError(imageError);

        // Display Image Preview
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            dropzoneContent.style.display = 'none';
            previewContainer.style.display = 'flex';
        };
        reader.readAsDataURL(file);
    }

    // Remove Selected Image
    removeImageBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetImageInput();
    });

    function resetImageInput() {
        imageInput.value = '';
        imagePreview.src = '';
        previewContainer.style.display = 'none';
        dropzoneContent.style.display = 'flex';
    }

    // --- Validation Helpers ---
    function showError(element, message) {
        element.textContent = message;
    }

    function clearError(element) {
        element.textContent = '';
    }

    function validateForm() {
        let isValid = true;

        if (!nameInput.value.trim()) {
            showError(nameError, 'Name is required.');
            isValid = false;
        } else {
            clearError(nameError);
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailInput.value.trim()) {
            showError(emailError, 'Email address is required.');
            isValid = false;
        } else if (!emailPattern.test(emailInput.value.trim())) {
            showError(emailError, 'Please enter a valid email address.');
            isValid = false;
        } else {
            clearError(emailError);
        }

        if (!imageInput.files.length) {
            showError(imageError, 'Profile image is required.');
            isValid = false;
        } else {
            clearError(imageError);
        }

        return isValid;
    }

    // --- Toast Notifications ---
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' 
            ? '<i class="fa-solid fa-circle-check"></i>' 
            : '<i class="fa-solid fa-circle-exclamation"></i>';

        toast.innerHTML = `
            ${icon}
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);

        // Slide in
        setTimeout(() => toast.classList.add('show'), 50);

        // Slide out and remove
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, 3500);
    }

    // --- Form Submit handler ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        // Set Loading state
        submitBtn.disabled = true;
        const origBtnHtml = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="btn-text">Saving data...</span><i class="fa-solid fa-spinner fa-spin btn-icon"></i>';

        const formData = new FormData(form);

        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Server returned an error.');
            }

            // Success feedback
            showToast(result.message || 'Profile saved successfully!');
            form.reset();
            resetImageInput();
            
            // Reload user directory list
            await fetchUsers();

        } catch (error) {
            console.error('Submission failed:', error);
            showToast(error.message || 'An error occurred during submission.', 'error');
        } finally {
            // Restore button state
            submitBtn.disabled = false;
            submitBtn.innerHTML = origBtnHtml;
        }
    });

    // --- Fetch Users List ---
    async function fetchUsers() {
        try {
            const response = await fetch('/api/users');
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch directory records.');
            }

            renderUsers(data.users);

        } catch (error) {
            console.error('Error fetching data:', error);
            usersList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-triangle-exclamation empty-icon" style="color: var(--error)"></i>
                    <p>Failed to query profile database.</p>
                    <p style="font-size: 0.8rem; color: var(--text-muted)">${error.message}</p>
                </div>
            `;
        }
    }

    // --- Render Users in Registry ---
    function renderUsers(users) {
        if (!users || users.length === 0) {
            usersList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-users-slash empty-icon"></i>
                    <p>No profiles found in the registry.</p>
                    <p style="font-size: 0.8rem; color: var(--text-muted)">Be the first to submit a profile!</p>
                </div>
            `;
            return;
        }

        usersList.innerHTML = users.map(user => {
            // Format Timestamp
            const date = new Date(user.created_at);
            const timeFormatted = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateFormatted = date.toLocaleDateString([], { month: 'short', day: 'numeric' });

            return `
                <div class="user-card">
                    <div class="avatar-wrapper">
                        <img src="${user.image_path}" alt="${user.name}" class="user-avatar">
                    </div>
                    <div class="user-card-content">
                        <div class="user-name">${escapeHTML(user.name)}</div>
                        <div class="user-email">
                            <i class="fa-regular fa-envelope"></i>
                            <span>${escapeHTML(user.email)}</span>
                        </div>
                        ${user.bio ? `<div class="user-bio">${escapeHTML(user.bio)}</div>` : ''}
                    </div>
                    <span class="user-time" title="${date.toLocaleString()}">${dateFormatted}, ${timeFormatted}</span>
                </div>
            `;
        }).join('');
    }

    // Basic HTML escaping helper to prevent XSS
    function escapeHTML(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
});
