// Settings functionality
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.loggedIn) {
        window.location.href = 'index.html';
        return;
    }

    // DOM Elements
    const profileForm = document.getElementById('profile-form');
    const themeSelect = document.getElementById('profile-theme');
    const chartStyleSelect = document.getElementById('profile-chart-style');
    const budgetAlertToggle = document.getElementById('notify-budget');
    const weeklyReportToggle = document.getElementById('notify-weekly');
    const largeTransactionToggle = document.getElementById('notify-large');
    const exportDataBtn = document.getElementById('export-data');
    const importDataBtn = document.getElementById('import-data');
    const resetDataBtn = document.getElementById('reset-data');

    // Load user settings
    loadUserSettings();

    // Profile form submission
    if (profileForm) {
        profileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const name = document.getElementById('profile-name').value;
            const email = document.getElementById('profile-email').value;
            const currency = document.getElementById('profile-currency').value;
            const budget = parseFloat(document.getElementById('profile-budget').value) || 0;
            
            // Update user data
            updateUserSettings({
                name: name,
                email: email,
                currency: currency,
                budget: budget
            });
            
            showAlert('Profile settings saved successfully!', 'success');
        });
    }

    // Theme change
    if (themeSelect) {
        themeSelect.addEventListener('change', function() {
            const theme = this.value;
            applyTheme(theme);
            updateUserSettings({ theme: theme });
        });
    }

    // Chart style change
    if (chartStyleSelect) {
        chartStyleSelect.addEventListener('change', function() {
            updateUserSettings({ chartStyle: this.value });
            showAlert('Chart style updated!', 'success');
        });
    }

    // Notification toggles
    if (budgetAlertToggle) {
        budgetAlertToggle.addEventListener('change', function() {
            updateNotificationSetting('budget', this.checked);
        });
    }

    if (weeklyReportToggle) {
        weeklyReportToggle.addEventListener('change', function() {
            updateNotificationSetting('weekly', this.checked);
        });
    }

    if (largeTransactionToggle) {
        largeTransactionToggle.addEventListener('change', function() {
            updateNotificationSetting('large', this.checked);
        });
    }

    // Export data
    if (exportDataBtn) {
        exportDataBtn.addEventListener('click', exportAllData);
    }

    // Import data
    if (importDataBtn) {
        importDataBtn.addEventListener('click', function() {
            document.getElementById('import-file').click();
        });

        const importFileInput = document.createElement('input');
        importFileInput.type = 'file';
        importFileInput.id = 'import-file';
        importFileInput.accept = '.csv';
        importFileInput.style.display = 'none';
        importFileInput.addEventListener('change', handleFileImport);
        document.body.appendChild(importFileInput);
    }

    // Reset data
    if (resetDataBtn) {
        resetDataBtn.addEventListener('click', function() {
            if (confirm('Are you sure you want to reset all data? This action cannot be undone.')) {
                resetAllData();
            }
        });
    }

    // Load user settings
    function loadUserSettings() {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const currentUserData = JSON.parse(localStorage.getItem('currentUser'));
        const user = users.find(u => u.id === currentUserData.userId);
        
        if (user) {
            // Update profile form
            if (document.getElementById('profile-name')) {
                document.getElementById('profile-name').value = user.name || '';
            }
            if (document.getElementById('profile-email')) {
                document.getElementById('profile-email').value = user.email || '';
            }
            if (document.getElementById('profile-currency')) {
                document.getElementById('profile-currency').value = user.settings?.currency || 'USD';
            }
            if (document.getElementById('profile-budget')) {
                document.getElementById('profile-budget').value = user.settings?.budget || '';
            }
            
            // Update theme
            if (themeSelect) {
                themeSelect.value = user.settings?.theme || 'light';
                applyTheme(user.settings?.theme || 'light');
            }
            
            // Update chart style
            if (chartStyleSelect) {
                chartStyleSelect.value = user.settings?.chartStyle || 'default';
            }
            
            // Update notification toggles
            if (budgetAlertToggle) {
                budgetAlertToggle.checked = user.settings?.notifications?.budget || false;
            }
            if (weeklyReportToggle) {
                weeklyReportToggle.checked = user.settings?.notifications?.weekly || false;
            }
            if (largeTransactionToggle) {
                largeTransactionToggle.checked = user.settings?.notifications?.large || false;
            }
        }
    }

    // Apply theme
    function applyTheme(theme) {
        if (theme === 'dark' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.body.setAttribute('data-theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
        }
    }

    // Update user settings
    function updateUserSettings(updates) {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const currentUserData = JSON.parse(localStorage.getItem('currentUser'));
        const userIndex = users.findIndex(u => u.id === currentUserData.userId);
        
        if (userIndex !== -1) {
            // Update user data
            if (updates.name) users[userIndex].name = updates.name;
            if (updates.email) users[userIndex].email = updates.email;
            
            // Update settings
            if (!users[userIndex].settings) {
                users[userIndex].settings = {};
            }
            
            if (updates.currency) users[userIndex].settings.currency = updates.currency;
            if (updates.budget !== undefined) users[userIndex].settings.budget = updates.budget;
            if (updates.theme) users[userIndex].settings.theme = updates.theme;
            if (updates.chartStyle) users[userIndex].settings.chartStyle = updates.chartStyle;
            
            // Update current user session
            if (updates.name) {
                currentUserData.name = updates.name;
                localStorage.setItem('currentUser', JSON.stringify(currentUserData));
                
                // Update UI if on dashboard
                const userGreeting = document.getElementById('user-greeting');
                if (userGreeting) {
                    userGreeting.textContent = `Welcome, ${updates.name}!`;
                }
            }
            
            localStorage.setItem('users', JSON.stringify(users));
        }
    }

    // Update notification setting
    function updateNotificationSetting(type, enabled) {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const currentUserData = JSON.parse(localStorage.getItem('currentUser'));
        const userIndex = users.findIndex(u => u.id === currentUserData.userId);
        
        if (userIndex !== -1) {
            if (!users[userIndex].settings) {
                users[userIndex].settings = {};
            }
            if (!users[userIndex].settings.notifications) {
                users[userIndex].settings.notifications = {};
            }
            
            users[userIndex].settings.notifications[type] = enabled;
            localStorage.setItem('users', JSON.stringify(users));
            
            showAlert('Notification settings updated!', 'success');
        }
    }

    // Export all data
    function exportAllData() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const transactions = JSON.parse(localStorage.getItem(`transactions_${currentUser.userId}`)) || [];
        
        if (transactions.length === 0) {
            showAlert('No data to export', 'error');
            return;
        }

        const csvContent = "data:text/csv;charset=utf-8," 
            + "Date,Description,Category,Type,Amount\n"
            + transactions.map(transaction => 
                `"${transaction.date}","${transaction.description}","${transaction.category}","${transaction.type}","${transaction.amount}"`
            ).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "financial_tracker_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showAlert('All data exported successfully!', 'success');
    }

    // Handle file import
    function handleFileImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const csv = e.target.result;
                const lines = csv.split('\n');
                const transactions = [];
                
                // Skip header row
                for (let i = 1; i < lines.length; i++) {
                    const line = lines[i].trim();
                    if (!line) continue;
                    
                    const [date, description, category, type, amount] = line.split(',').map(field => 
                        field.replace(/^"|"$/g, '')
                    );
                    
                    if (date && description && category && type && amount) {
                        transactions.push({
                            id: generateID(),
                            date: date,
                            description: description,
                            category: category,
                            type: type.toLowerCase(),
                            amount: parseFloat(amount),
                            userId: JSON.parse(localStorage.getItem('currentUser')).userId
                        });
                    }
                }
                
                if (transactions.length > 0) {
                    // Save imported transactions
                    const currentTransactions = JSON.parse(localStorage.getItem(`transactions_${JSON.parse(localStorage.getItem('currentUser')).userId}`)) || [];
                    const updatedTransactions = [...currentTransactions, ...transactions];
                    localStorage.setItem(`transactions_${JSON.parse(localStorage.getItem('currentUser')).userId}`, JSON.stringify(updatedTransactions));
                    
                    showAlert(`Successfully imported ${transactions.length} transactions!`, 'success');
                    
                    // Refresh the page to show imported data
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                } else {
                    showAlert('No valid transactions found in the file', 'error');
                }
            } catch (error) {
                showAlert('Error importing file: ' + error.message, 'error');
            }
        };
        
        reader.readAsText(file);
        event.target.value = ''; // Reset file input
    }

    // Reset all data
    function resetAllData() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        localStorage.removeItem(`transactions_${currentUser.userId}`);
        showAlert('All data has been reset!', 'success');
        
        // Refresh the page
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    }

    // Generate random ID
    function generateID() {
        return Math.floor(Math.random() * 1000000);
    }

    // Show alert message
    function showAlert(message, type) {
        // Remove existing alerts
        const existingAlert = document.querySelector('.alert');
        if (existingAlert) {
            existingAlert.remove();
        }
        
        // Create alert element
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `
            <span>${message}</span>
            <button class="alert-close">&times;</button>
        `;
        
        // Add styles
        alert.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: var(--border-radius);
            color: white;
            font-weight: 500;
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: space-between;
            min-width: 300px;
            box-shadow: var(--box-shadow);
            animation: slideIn 0.3s ease;
        `;
        
        if (type === 'success') {
            alert.style.backgroundColor = '#10b981';
        } else if (type === 'error') {
            alert.style.backgroundColor = '#ef4444';
        } else {
            alert.style.backgroundColor = '#6366f1';
        }
        
        // Add close button functionality
        const closeBtn = alert.querySelector('.alert-close');
        closeBtn.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 1.2rem;
            cursor: pointer;
            padding: 0;
            margin-left: 10px;
        `;
        
        closeBtn.addEventListener('click', () => {
            alert.remove();
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (alert.parentElement) {
                alert.remove();
            }
        }, 5000);
        
        document.body.appendChild(alert);
    }

    // Initialize theme based on system preference
    function initializeTheme() {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const currentUserData = JSON.parse(localStorage.getItem('currentUser'));
        const user = users.find(u => u.id === currentUserData.userId);
        
        if (user && user.settings?.theme === 'auto') {
            applyTheme('auto');
        }
    }

    // Initialize
    initializeTheme();
});