// Authentication JavaScript

// Initialize auth page
document.addEventListener('DOMContentLoaded', function() {
    initializeAuthForms();
    initializePasswordToggle();
    initializeDemoCredentials();
});

// Initialize authentication forms
function initializeAuthForms() {
    const registerForm = document.getElementById('registerForm');
    const loginForm = document.getElementById('loginForm');
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        initializeRoleToggle();
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
}

// Initialize role toggle for registration
function initializeRoleToggle() {
    const roleRadios = document.querySelectorAll('input[name="role"]');
    const emergencySection = document.getElementById('emergencyContactSection');
    
    roleRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'tourist') {
                emergencySection.style.display = 'block';
            } else {
                emergencySection.style.display = 'none';
            }
        });
    });
}

// Initialize password toggle functionality
function initializePasswordToggle() {
    window.togglePassword = function(fieldId) {
        const field = document.getElementById(fieldId);
        const button = field.parentElement.querySelector('button');
        const icon = button.querySelector('i');
        
        if (field.type === 'password') {
            field.type = 'text';
            icon.className = 'fas fa-eye-slash text-white-50';
        } else {
            field.type = 'password';
            icon.className = 'fas fa-eye text-white-50';
        }
    };
}

// Initialize demo credentials
function initializeDemoCredentials() {
    window.fillDemoCredentials = function(role) {
        const emailField = document.getElementById('email');
        const passwordField = document.getElementById('password');
        
        const demoCredentials = {
            tourist: {
                email: 'tourist@demo.com',
                password: 'demo123'
            },
            guide: {
                email: 'guide@demo.com',
                password: 'demo123'
            },
            admin: {
                email: 'admin@demo.com',
                password: 'demo123'
            }
        };
        
        const creds = demoCredentials[role];
        if (creds && emailField && passwordField) {
            emailField.value = creds.email;
            passwordField.value = creds.password;
            
            showNotification(`Demo credentials filled for ${role}`, 'info');
        }
    };
}

// Handle user registration
async function handleRegister(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        email: formData.get('email') || document.getElementById('email').value,
        password: document.getElementById('password').value,
        confirmPassword: document.getElementById('confirmPassword').value,
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        phone: document.getElementById('phone').value,
        role: document.querySelector('input[name="role"]:checked').value
    };
    
    // Validation
    if (!validateRegistrationData(data)) {
        return;
    }
    
    // Add emergency contact for tourists
    if (data.role === 'tourist') {
        const emergencyName = document.getElementById('emergencyName').value;
        const emergencyPhone = document.getElementById('emergencyPhone').value;
        const emergencyRelation = document.getElementById('emergencyRelation').value;
        
        if (emergencyName && emergencyPhone) {
            data.emergencyContacts = [{
                name: emergencyName,
                phone: emergencyPhone,
                relationship: emergencyRelation
            }];
        }
    }
    
    const submitButton = e.target.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;
    
    try {
        // Show loading state
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Creating Account...';
        submitButton.disabled = true;
        
        // Call API
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: data.email,
                password: data.password,
                firstName: data.firstName,
                lastName: data.lastName,
                phone: data.phone,
                role: data.role,
                emergencyContacts: data.emergencyContacts || []
            })
        });
        if (!response.ok) {
            const err = await response.json().catch(() => ({ error: 'Registration failed' }));
            throw new Error(err.error || 'Registration failed');
        }
        const result = await response.json();
        
        // Use returned digital ID
        const digitalId = result?.user?.digitalId || '';
        
        // Show success modal
        document.getElementById('digitalIdDisplay').textContent = digitalId;
        const successModal = new bootstrap.Modal(document.getElementById('successModal'));
        successModal.show();
        
        // Reset form
        e.target.reset();
        
        showNotification('Account created successfully!', 'success');
        
    } catch (error) {
        console.error('Registration error:', error);
        showNotification(error.message || 'Registration failed. Please try again.', 'danger');
    } finally {
        // Reset button
        submitButton.innerHTML = originalText;
        submitButton.disabled = false;
    }
}

// Handle user login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    if (!email || !password) {
        showNotification('Please enter both email and password', 'warning');
        return;
    }
    
    const submitButton = e.target.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;
    
    try {
        // Show loading state
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Signing In...';
        submitButton.disabled = true;
        
        // Call API
        const resp = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        if (!resp.ok) {
            const err = await resp.json().catch(() => ({ error: 'Invalid email or password' }));
            throw new Error(err.error || 'Login failed');
        }
        const response = await resp.json();
        
        // Store auth token and user info
        const token = response.token;
        localStorage.setItem('authToken', token);
        localStorage.setItem('userRole', response.user.role);
        localStorage.setItem('userId', response.user.id);
        localStorage.setItem('userEmail', response.user.email);
        
        showNotification('Login successful! Redirecting...', 'success');
        
        // Update navbar immediately if available
        if (typeof window.initAuthUI === 'function') {
            window.initAuthUI();
        }

        // Redirect based on role
        setTimeout(() => {
            switch (response.user.role) {
                case 'admin':
                    window.location.href = '/admin';
                    break;
                case 'guide':
                    window.location.href = '/guide';
                    break;
                default:
                    window.location.href = '/tourist';
            }
        }, 1500);
        
    } catch (error) {
        console.error('Login error:', error);
        showNotification(error.message || 'Login failed. Please check your credentials.', 'danger');
    } finally {
        // Reset button
        submitButton.innerHTML = originalText;
        submitButton.disabled = false;
    }
}

// Validate registration data
function validateRegistrationData(data) {
    if (!data.firstName.trim()) {
        showNotification('First name is required', 'warning');
        return false;
    }
    
    if (!data.lastName.trim()) {
        showNotification('Last name is required', 'warning');
        return false;
    }
    
    if (!validateEmail(data.email)) {
        showNotification('Please enter a valid email address', 'warning');
        return false;
    }
    
    if (!validatePhone(data.phone)) {
        showNotification('Please enter a valid phone number', 'warning');
        return false;
    }
    
    if (!validatePassword(data.password)) {
        showNotification('Password must be at least 6 characters long', 'warning');
        return false;
    }
    
    if (data.password !== data.confirmPassword) {
        showNotification('Passwords do not match', 'warning');
        return false;
    }
    
    return true;
}

// Simulate API call (replace with actual API calls)
async function simulateAPICall(url, data) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // Simulate different responses based on URL
            if (url.includes('/register')) {
                if (data.email === 'existing@demo.com') {
                    reject(new Error('User already exists with this email'));
                } else {
                    resolve({
                        success: true,
                        user: {
                            id: 'demo-user-' + Date.now(),
                            email: data.email,
                            role: data.role,
                            digitalId: 'STTSE-' + Date.now()
                        }
                    });
                }
            } else if (url.includes('/login')) {
                // Demo credentials
                const validCredentials = [
                    { email: 'tourist@demo.com', password: 'demo123', role: 'tourist' },
                    { email: 'guide@demo.com', password: 'demo123', role: 'guide' },
                    { email: 'admin@demo.com', password: 'demo123', role: 'admin' }
                ];
                
                const validUser = validCredentials.find(
                    cred => cred.email === data.email && cred.password === data.password
                );
                
                if (validUser) {
                    resolve({
                        success: true,
                        user: {
                            id: 'demo-user-' + validUser.role,
                            email: validUser.email,
                            role: validUser.role,
                            digitalId: 'STTSE-' + validUser.role.toUpperCase()
                        }
                    });
                } else {
                    reject(new Error('Invalid email or password'));
                }
            }
        }, 1500); // Simulate network delay
    });
}

// Utility functions
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^\+?[\d\s\-\(\)]{10,}$/;
    return re.test(phone);
}

function validatePassword(password) {
    return password && password.length >= 6;
}

function showNotification(message, type, duration = 4000) {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    `;
    
    const iconMap = {
        success: 'check-circle',
        danger: 'exclamation-triangle',
        warning: 'exclamation-circle',
        info: 'info-circle'
    };
    
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="fas fa-${iconMap[type]} me-2"></i>
            ${message}
        </div>
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, duration);
}