// Main application functionality
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.loggedIn) {
        window.location.href = 'index.html';
        return;
    }

    // Update user greeting
    const userGreeting = document.getElementById('user-greeting');
    if (userGreeting) {
        userGreeting.textContent = `Welcome, ${currentUser.name || 'User'}!`;
    }

    // Initialize transactions array from localStorage or empty array
    let transactions = JSON.parse(localStorage.getItem(`transactions_${currentUser.userId}`)) || [];
    
    // DOM Elements
    const transactionForm = document.getElementById('transaction-form');
    const transactionsList = document.getElementById('transaction-list');
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpensesEl = document.getElementById('total-expenses');
    const balanceEl = document.getElementById('balance');
    const monthlyBudgetEl = document.getElementById('monthly-budget');
    const budgetRemainingEl = document.getElementById('budget-remaining');
    const expenseChart = document.getElementById('expense-chart');
    const monthlyComparisonChart = document.getElementById('monthly-comparison-chart');
    const incomeExpenseChart = document.getElementById('income-expense-chart');
    const recentTransactionsBody = document.getElementById('recent-transactions-body');
    const navLinks = document.querySelectorAll('.nav-links a');
    const pages = document.querySelectorAll('.page');
    const logoutBtn = document.getElementById('logout-btn');

    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = link.getAttribute('data-page');
            
            // Update active nav link
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Show corresponding page
            pages.forEach(page => {
                page.classList.remove('active');
                if (page.id === `${pageId}-page`) {
                    page.classList.add('active');
                }
            });
            
            // Refresh charts when switching to dashboard or reports
            if (pageId === 'dashboard' || pageId === 'reports') {
                updateCharts();
            }
            
            // Load API key when switching to AI Assistant
            if (pageId === 'ai-assistant') {
                loadApiKey();
            }
        });
    });

    // Logout functionality
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('Are you sure you want to logout?')) {
                localStorage.removeItem('currentUser');
                window.location.href = 'index.html';
            }
        });
    }

    // Add Transaction
    if (transactionForm) {
        // Set default date to today
        const dateInput = document.getElementById('transaction-date');
        if (dateInput) {
            dateInput.valueAsDate = new Date();
        }

        transactionForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const description = document.getElementById('transaction-description').value;
            const amount = parseFloat(document.getElementById('transaction-amount').value);
            const type = document.getElementById('transaction-type').value;
            const category = document.getElementById('transaction-category').value;
            const date = document.getElementById('transaction-date').value;
            
            // Create new transaction object
            const transaction = {
                id: generateID(),
                description,
                amount,
                type,
                category,
                date,
                userId: currentUser.userId
            };
            
            // Add to transactions array
            transactions.push(transaction);
            
            // Save to localStorage
            updateLocalStorage();
            
            // Update UI
            updateUI();
            
            // Reset form
            transactionForm.reset();
            dateInput.valueAsDate = new Date();
            
            // Show success message
            showAlert('Transaction added successfully!', 'success');
        });
    }

    // Generate random ID
    function generateID() {
        return Math.floor(Math.random() * 1000000);
    }

    // Update localStorage
    function updateLocalStorage() {
        localStorage.setItem(`transactions_${currentUser.userId}`, JSON.stringify(transactions));
    }

    // Delete transaction
    function deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            transactions = transactions.filter(transaction => transaction.id !== id);
            updateLocalStorage();
            updateUI();
            showAlert('Transaction deleted successfully!', 'success');
        }
    }

    // Update UI
    function updateUI() {
        updateTransactionsList();
        updateSummary();
        updateCharts();
        updateRecentTransactions();
        updateStatCards();
        updateBudgetInfo();
    }

    // Update transactions list
    function updateTransactionsList() {
        if (!transactionsList) return;
        
        transactionsList.innerHTML = '';
        
        if (transactions.length === 0) {
            transactionsList.innerHTML = '<tr><td colspan="6" class="text-center">No transactions found</td></tr>';
            return;
        }
        
        // Sort transactions by date (newest first)
        const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
        
        sortedTransactions.forEach(transaction => {
            const row = document.createElement('tr');
            
            // Format amount with currency symbol
            const formattedAmount = formatCurrency(transaction.amount);
            
            // Set row class based on transaction type
            row.className = transaction.type === 'income' ? 'income-row' : 'expense-row';
            
            row.innerHTML = `
                <td>${formatDate(transaction.date)}</td>
                <td>${transaction.description}</td>
                <td>${transaction.category}</td>
                <td><span class="badge ${transaction.type === 'income' ? 'badge-success' : 'badge-danger'}">${transaction.type}</span></td>
                <td class="${transaction.type === 'income' ? 'income-amount' : 'expense-amount'}">${formattedAmount}</td>
                <td>
                    <button class="action-btn delete-btn" onclick="app.deleteTransaction(${transaction.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            transactionsList.appendChild(row);
        });
    }

    // Update recent transactions (for dashboard)
    function updateRecentTransactions() {
        if (!recentTransactionsBody) return;
        
        recentTransactionsBody.innerHTML = '';
        
        // Get 5 most recent transactions
        const recentTransactions = [...transactions]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);
        
        if (recentTransactions.length === 0) {
            recentTransactionsBody.innerHTML = '<tr><td colspan="5" class="text-center">No transactions found</td></tr>';
            return;
        }
        
        recentTransactions.forEach(transaction => {
            const row = document.createElement('tr');
            const formattedAmount = formatCurrency(transaction.amount);
            
            row.innerHTML = `
                <td>${formatDate(transaction.date)}</td>
                <td>${transaction.description}</td>
                <td>${transaction.category}</td>
                <td><span class="badge ${transaction.type === 'income' ? 'badge-success' : 'badge-danger'}">${transaction.type}</span></td>
                <td class="${transaction.type === 'income' ? 'income-amount' : 'expense-amount'}">${formattedAmount}</td>
            `;
            
            recentTransactionsBody.appendChild(row);
        });
    }

    // Update financial summary
    function updateSummary() {
        // Calculate income, expenses, and balance
        const income = transactions
            .filter(transaction => transaction.type === 'income')
            .reduce((total, transaction) => total + transaction.amount, 0);
        
        const expenses = transactions
            .filter(transaction => transaction.type === 'expense')
            .reduce((total, transaction) => total + transaction.amount, 0);
        
        const balance = income - expenses;
        
        // Update UI
        if (totalIncomeEl) totalIncomeEl.textContent = formatCurrency(income);
        if (totalExpensesEl) totalExpensesEl.textContent = formatCurrency(expenses);
        if (balanceEl) balanceEl.textContent = formatCurrency(balance);
    }

    // Update budget information
    function updateBudgetInfo() {
        const userSettings = getUserSettings();
        const budget = userSettings.budget || 0;
        
        if (monthlyBudgetEl) {
            monthlyBudgetEl.textContent = formatCurrency(budget);
        }
        
        // Calculate remaining budget
        const currentMonthExpenses = getCurrentMonthExpenses();
        const remaining = budget - currentMonthExpenses;
        
        if (budgetRemainingEl) {
            budgetRemainingEl.textContent = formatCurrency(remaining);
            budgetRemainingEl.className = remaining >= 0 ? 'text-success' : 'text-danger';
        }
    }

    // Get current month expenses
    function getCurrentMonthExpenses() {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        return transactions
            .filter(transaction => {
                const transactionDate = new Date(transaction.date);
                return transaction.type === 'expense' &&
                       transactionDate.getMonth() === currentMonth &&
                       transactionDate.getFullYear() === currentYear;
            })
            .reduce((total, transaction) => total + transaction.amount, 0);
    }

    // Update stat cards on dashboard
    function updateStatCards() {
        // Get stat card elements
        const totalTransactionsEl = document.getElementById('total-transactions');
        const avgExpenseEl = document.getElementById('avg-expense');
        const largestExpenseEl = document.getElementById('largest-expense');
        const savingsRateEl = document.getElementById('savings-rate');
        const savingsTrendEl = document.getElementById('savings-trend');
        
        if (totalTransactionsEl) {
            totalTransactionsEl.textContent = transactions.length;
        }
        
        if (avgExpenseEl) {
            const expenses = transactions.filter(t => t.type === 'expense');
            const avgExpense = expenses.length > 0 
                ? expenses.reduce((sum, t) => sum + t.amount, 0) / expenses.length 
                : 0;
            avgExpenseEl.textContent = formatCurrency(avgExpense);
        }
        
        if (largestExpenseEl) {
            const expenses = transactions.filter(t => t.type === 'expense');
            const largestExpense = expenses.length > 0 
                ? Math.max(...expenses.map(t => t.amount)) 
                : 0;
            largestExpenseEl.textContent = formatCurrency(largestExpense);
        }
        
        if (savingsRateEl && savingsTrendEl) {
            const income = transactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0);
            
            const expenses = transactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);
            
            const savingsRate = income > 0 
                ? Math.round(((income - expenses) / income) * 100) 
                : 0;
            
            savingsRateEl.textContent = savingsRate + '%';
            
            // Update trend indicator
            if (savingsRate > 20) {
                savingsTrendEl.innerHTML = '<i class="fas fa-arrow-up"></i>';
                savingsTrendEl.className = 'trend up';
            } else if (savingsRate < 0) {
                savingsTrendEl.innerHTML = '<i class="fas fa-arrow-down"></i>';
                savingsTrendEl.className = 'trend down';
            } else {
                savingsTrendEl.innerHTML = '<i class="fas fa-minus"></i>';
                savingsTrendEl.className = 'trend';
            }
        }
    }

    // Update charts
    function updateCharts() {
        updateExpenseChart();
        updateMonthlyComparisonChart();
        updateIncomeExpenseChart();
    }

    // Update expense chart
    function updateExpenseChart() {
        if (!expenseChart) return;
        
        // Get expense categories and amounts
        const expensesByCategory = {};
        
        transactions
            .filter(transaction => transaction.type === 'expense')
            .forEach(transaction => {
                if (expensesByCategory[transaction.category]) {
                    expensesByCategory[transaction.category] += transaction.amount;
                } else {
                    expensesByCategory[transaction.category] = transaction.amount;
                }
            });
        
        // Prepare data for chart
        const categories = Object.keys(expensesByCategory);
        const amounts = Object.values(expensesByCategory);
        
        // Define colors for categories
        const backgroundColors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
            '#FF9F40', '#8AC926', '#1982C4', '#6A4C93', '#F15BB5'
        ];
        
        // Create or update chart
        if (window.expenseChartInstance) {
            window.expenseChartInstance.destroy();
        }
        
        window.expenseChartInstance = new Chart(expenseChart, {
            type: 'pie',
            data: {
                labels: categories,
                datasets: [{
                    data: amounts,
                    backgroundColor: backgroundColors.slice(0, categories.length),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            boxWidth: 15,
                            padding: 15
                        }
                    },
                    title: {
                        display: true,
                        text: 'Expense Breakdown by Category',
                        font: {
                            size: 16
                        }
                    }
                }
            }
        });
    }

    // Update monthly comparison chart
    function updateMonthlyComparisonChart() {
        if (!monthlyComparisonChart) return;
        
        // Get last 6 months
        const months = [];
        const currentDate = new Date();
        
        for (let i = 5; i >= 0; i--) {
            const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            months.push(month);
        }
        
        // Calculate income and expenses for each month
        const monthlyData = months.map(month => {
            const monthName = month.toLocaleString('default', { month: 'short' });
            const year = month.getFullYear();
            const monthKey = `${monthName} ${year}`;
            
            const monthIncome = transactions
                .filter(transaction => {
                    const transactionDate = new Date(transaction.date);
                    return transaction.type === 'income' && 
                           transactionDate.getMonth() === month.getMonth() && 
                           transactionDate.getFullYear() === month.getFullYear();
                })
                .reduce((total, transaction) => total + transaction.amount, 0);
            
            const monthExpenses = transactions
                .filter(transaction => {
                    const transactionDate = new Date(transaction.date);
                    return transaction.type === 'expense' && 
                           transactionDate.getMonth() === month.getMonth() && 
                           transactionDate.getFullYear() === month.getFullYear();
                })
                .reduce((total, transaction) => total + transaction.amount, 0);
            
            return {
                month: monthKey,
                income: monthIncome,
                expenses: monthExpenses
            };
        });
        
        // Prepare data for chart
        const labels = monthlyData.map(data => data.month);
        const incomeData = monthlyData.map(data => data.income);
        const expenseData = monthlyData.map(data => data.expenses);
        
        // Create or update chart
        if (window.monthlyComparisonChartInstance) {
            window.monthlyComparisonChartInstance.destroy();
        }
        
        window.monthlyComparisonChartInstance = new Chart(monthlyComparisonChart, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Income',
                        data: incomeData,
                        backgroundColor: 'rgba(75, 192, 192, 0.7)',
                        borderColor: 'rgba(75, 192, 192, 1)',
                        borderWidth: 1
                    },
                    {
                        label: 'Expenses',
                        data: expenseData,
                        backgroundColor: 'rgba(255, 99, 132, 0.7)',
                        borderColor: 'rgba(255, 99, 132, 1)',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value;
                            }
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Monthly Income vs Expenses',
                        font: {
                            size: 16
                        }
                    }
                }
            }
        });
    }

    // Update income vs expense chart for dashboard
    function updateIncomeExpenseChart() {
        if (!incomeExpenseChart) return;
        
        // Calculate total income and expenses
        const income = transactions
            .filter(transaction => transaction.type === 'income')
            .reduce((total, transaction) => total + transaction.amount, 0);
        
        const expenses = transactions
            .filter(transaction => transaction.type === 'expense')
            .reduce((total, transaction) => total + transaction.amount, 0);
        
        // Create or update chart
        if (window.incomeExpenseChartInstance) {
            window.incomeExpenseChartInstance.destroy();
        }
        
        window.incomeExpenseChartInstance = new Chart(incomeExpenseChart, {
            type: 'doughnut',
            data: {
                labels: ['Income', 'Expenses'],
                datasets: [{
                    data: [income, expenses],
                    backgroundColor: ['rgba(75, 192, 192, 0.7)', 'rgba(255, 99, 132, 0.7)'],
                    borderColor: ['rgba(75, 192, 192, 1)', 'rgba(255, 99, 132, 1)'],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    title: {
                        display: true,
                        text: 'Income vs Expenses',
                        font: {
                            size: 16
                        }
                    }
                }
            }
        });
    }

    // Format currency
    function formatCurrency(amount) {
        const userSettings = getUserSettings();
        const currency = userSettings.currency || 'USD';
        
        const formatter = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        });
        
        return formatter.format(amount);
    }

    // Format date
    function formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    }

    // Get user settings
    function getUserSettings() {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const user = users.find(u => u.id === currentUser.userId);
        return user ? user.settings : {};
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

    // Clear all transactions
    const clearAllBtn = document.getElementById('clear-all');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', function() {
            if (confirm('Are you sure you want to clear all transactions? This cannot be undone.')) {
                transactions = [];
                updateLocalStorage();
                updateUI();
                showAlert('All transactions cleared!', 'success');
            }
        });
    }

    // Export data
    const exportBtn = document.getElementById('export-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', function() {
            exportData();
        });
    }

    // Export data to CSV
    function exportData() {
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
        link.setAttribute("download", "financial_data.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showAlert('Data exported successfully!', 'success');
    }

    // Initialize UI
    updateUI();

    // Make functions available globally
    window.app = {
        deleteTransaction: deleteTransaction
    };

    // Initialize AI Assistant functionality
    initAIAssistant();
});
// AI Assistant Functions - Complete Working Solution
let conversationHistory = [];

// Initialize AI Assistant
function initAIAssistant() {
    console.log('AI Assistant initialized');
    
    // Set up event listeners
    const sendButton = document.getElementById('ai-send-btn');
    const userInput = document.getElementById('ai-user-input');
    
    if (sendButton) {
        sendButton.addEventListener('click', sendMessage);
    }
    
    if (userInput) {
        userInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }
    
    // Initialize conversation
    conversationHistory = [
        {
            role: "system",
            content: "You are a helpful financial advisor assistant. Provide practical, actionable financial advice based on the user's transaction data."
        }
    ];
    
    // Load any saved API key
    loadApiKey();
}

// Send message function
async function sendMessage() {
    console.log('sendMessage called');
    const userInput = document.getElementById('ai-user-input');
    const message = userInput ? userInput.value.trim() : '';
    
    if (!message) {
        console.log('No message to send');
        return;
    }
    
    console.log('Sending message:', message);
    
    // Clear input
    if (userInput) {
        userInput.value = '';
    }
    
    // Add user message to chat
    addMessageToChat(message, 'user');
    
    // Get AI response
    await getAIResponse(message);
}

// Quick action function
async function askAI(question) {
    console.log('askAI called with:', question);
    const userInput = document.getElementById('ai-user-input');
    if (userInput) {
        userInput.value = question;
        await sendMessage();
    }
}

// Add message to chat UI
function addMessageToChat(message, sender) {
    console.log('Adding message to chat:', sender, message);
    const chatMessages = document.getElementById('ai-chat-messages');
    if (!chatMessages) {
        console.error('Chat messages element not found!');
        return;
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `ai-message ${sender === 'user' ? 'ai-user-message' : 'ai-assistant-message'}`;
    
    messageDiv.innerHTML = `
        <div class="message-avatar">${sender === 'user' ? 'You' : 'AI'}</div>
        <div class="message-content">
            <p>${message.replace(/\n/g, '<br>')}</p>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Get AI response - Completely self-contained
async function getAIResponse(userMessage) {
    console.log('getAIResponse called with:', userMessage);
    const statusElement = document.getElementById('ai-status');
    if (!statusElement) {
        console.error('Status element not found!');
        return;
    }
    
    statusElement.textContent = 'Thinking...';
    statusElement.className = 'ai-status thinking';
    
    // Simulate AI thinking (better UX)
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 700));
    
    try {
        // Add user message to conversation history
        conversationHistory.push({
            role: "user",
            content: userMessage
        });

        // Generate smart AI response
        const aiResponse = generateSmartAIResponse(userMessage);
        
        // Add AI response to conversation history
        conversationHistory.push({
            role: "assistant",
            content: aiResponse
        });

        // Keep conversation history manageable
        if (conversationHistory.length > 15) {
            conversationHistory = [
                conversationHistory[0], // keep system message
                ...conversationHistory.slice(-13) // keep last 13 messages
            ];
        }

        addMessageToChat(aiResponse, 'assistant');
        statusElement.textContent = 'Ready';
        statusElement.className = 'ai-status ready';
        
    } catch (error) {
        console.error('AI Error:', error);
        const fallbackResponse = "I'm here to help with your financial questions! What would you like to know about budgeting, saving, or investing?";
        addMessageToChat(fallbackResponse, 'assistant');
        statusElement.textContent = 'Ready';
        statusElement.className = 'ai-status ready';
    }
}

// Smart AI response generator - Completely self-contained
function generateSmartAIResponse(userMessage) {
    const message = userMessage.toLowerCase().trim();
    const financialData = getFinancialDataForAI();
    const transactions = JSON.parse(localStorage.getItem(`transactions_${JSON.parse(localStorage.getItem('currentUser')).userId}`)) || [];
    
    // Parse financial data
    const lines = financialData.split('\n');
    const income = parseFloat(lines[2]?.match(/\$([\d,]+\.?\d*)/)?.[1]?.replace(/,/g, '')) || 0;
    const expenses = parseFloat(lines[3]?.match(/\$([\d,]+\.?\d*)/)?.[1]?.replace(/,/g, '')) || 0;
    const balance = income - expenses;
    const savingsRate = income > 0 ? ((income - expenses) / income * 100).toFixed(1) : 0;
    
    // Analyze expense categories
    const expenseCategories = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expenseCategories[t.category] = (expenseCategories[t.category] || 0) + parseFloat(t.amount);
        });
    
    const topCategories = Object.entries(expenseCategories)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

    // Enhanced response system with better understanding
    if (message.includes('hello') || message.includes('hi') || message.includes('hey') || message === 'hi') {
        return `👋 Hello! I'm your AI Financial Assistant! 

**Your Financial Snapshot:**
• Monthly Income: $${income.toFixed(2)}
• Monthly Expenses: $${expenses.toFixed(2)}
• Current Balance: $${balance.toFixed(2)}
• Savings Rate: ${savingsRate}%

I can help you with budgeting, saving strategies, investment advice, debt management, and any financial questions you have. What would you like to discuss today? 😊`;
    }

    if (message.includes('thank') || message.includes('thanks')) {
        return `You're very welcome! 😊 I'm glad I could help. Remember, small consistent steps lead to big financial wins. Is there anything else you'd like to know about managing your money?`;
    }

    if (message.includes('how are you') || message.includes('how do you feel')) {
        return `I'm doing great! Ready to help you achieve your financial goals. 📈 Based on your data, I can see you're ${balance >= 0 ? 'on a good path' : 'facing some challenges'}. Let's work together to improve your financial health! What would you like to focus on?`;
    }

    // Saving and budgeting topics
    if (message.includes('save') || message.includes('saving') || message.includes('save money')) {
        return `💰 **Smart Saving Strategies for You**

**Current Situation:**
- Income: $${income.toFixed(2)}
- Expenses: $${expenses.toFixed(2)}
- Savings Rate: ${savingsRate}%

**Quick Wins:**
1. **Automate Savings**: Set up auto-transfer of $${(income * 0.1).toFixed(2)} on payday
2. **Review Subscriptions**: Cancel 1-2 unused services
3. **Meal Planning**: Save $${(expenses * 0.05).toFixed(2)} by reducing food waste
4. **Energy Efficiency**: Lower utilities by 10%

**Long-term Strategy:**
- Emergency Fund Goal: $${(expenses * 6).toFixed(2)}
- Monthly Target: $${(Math.max(0, balance) * 0.8).toFixed(2)}
- Timeline: ${(expenses * 6 / Math.max(1, balance * 0.8)).toFixed(1)} months

Would you like me to elaborate on any of these strategies?`;
    }

    if (message.includes('budget') || message.includes('spending') || message.includes('expense')) {
        return `📊 **Personalized Budget Analysis**

**Your Financial Snapshot:**
- Monthly Income: $${income.toFixed(2)}
- Monthly Expenses: $${expenses.toFixed(2)}
- Net Balance: $${balance.toFixed(2)}
- ${balance >= 0 ? '✅ Positive cash flow' : '⚠️ Negative cash flow'}

**Top Spending Categories:**
${topCategories.map(([cat, amt], index) => 
    `${index + 1}. **${cat}**: $${amt.toFixed(2)} (${((amt/income)*100).toFixed(1)}% of income)`
).join('\n') || 'No expense data available'}

**Budget Recommendations:**
${expenses > income * 0.7 ? 
`🚨 **Priority Focus**: Reduce expenses to $${(income * 0.6).toFixed(2)} or less
1. Target largest category for 15% reduction
2. Implement weekly spending reviews
3. Create cash-only system for discretionary spending` : 
`✅ **Good Foundation**: Optimize current budget
1. Fine-tune spending categories
2. Increase savings rate by 3-5%
3. Set category-specific limits`}

What specific area would you like to improve?`;
    }

    if (message.includes('invest') || message.includes('stock') || message.includes('crypto') || message.includes('grow money')) {
        const availableToInvest = Math.max(0, balance);
        
        return `📈 **Investment Readiness Assessment**

**Available for Investing:** $${availableToInvest.toFixed(2)} monthly

**Your Investor Profile:**
${availableToInvest > 1000 ? 
`🎯 **Aggressive Investor** (High capacity)
• Risk Tolerance: High
• Strategy: 70% stocks, 20% real estate, 10% crypto
• Target Return: 8-12% annually` :
availableToInvest > 500 ?
`⚖️ **Moderate Investor** (Good capacity)  
• Risk Tolerance: Medium
• Strategy: 60% stocks, 30% bonds, 10% cash
• Target Return: 6-9% annually` :
`🛡️ **Conservative Investor** (Building capacity)
• Risk Tolerance: Low  
• Strategy: 40% stocks, 50% bonds, 10% high-yield savings
• Target Return: 4-6% annually`}

**Recommendation:** ${availableToInvest > 0 ? 'Start with low-cost index funds' : 'Focus on increasing income/reducing expenses first'}

**First Steps:**
1. Build emergency fund of $${(expenses * 3).toFixed(2)}
2. Start with $${Math.min(100, availableToInvest * 0.5).toFixed(2)} in index funds
3. Automate monthly investments
4. Review quarterly

Would you like specific investment recommendations?`;
    }

    if (message.includes('debt') || message.includes('loan') || message.includes('credit card') || message.includes('owe')) {
        return `🎯 **Debt Management Strategy**

**Current Financial Position:**
${balance < 0 ? 
`⚠️ **Debt Accumulation Alert**
You're spending $${Math.abs(balance).toFixed(2)} more than you earn monthly.

**Immediate Actions:**
1. Reduce expenses by $${Math.abs(balance).toFixed(2)} this month
2. Focus on highest interest debt first
3. Contact creditors about payment plans
4. Explore side gigs for debt repayment` : 
`✅ **Debt Prevention Mode**
You have positive cash flow of $${balance.toFixed(2)} monthly.

**Proactive Measures:**
1. Pay credit cards in full monthly
2. Build emergency fund to $${(expenses * 3).toFixed(2)}
3. Keep credit utilization under 30%
4. Monitor credit reports regularly`}

What type of debt are you dealing with?`;
    }

    if (message.includes('emergency fund') || message.includes('safety') || message.includes('security')) {
        const emergencyFundGoal = expenses * 6;
        return `🛡️ **Financial Safety Plan**

**Emergency Fund Status:**
• Monthly Expenses: $${expenses.toFixed(2)}
• Recommended Fund: $${emergencyFundGoal.toFixed(2)} (6 months)
• ${balance >= 0 ? `Monthly Savings: $${(income - expenses).toFixed(2)}` : 'Need to balance budget first'}

**Priority Levels:**
1. **Starter Fund**: $1,000 (immediate emergencies)
2. **Basic Safety**: $${(expenses * 3).toFixed(2)} (3 months) 
3. **Full Security**: $${emergencyFundGoal.toFixed(2)} (6 months)

**Quick Start:**
- Open separate savings account
- Automate $${(income * 0.05).toFixed(2)} weekly transfers
- Redirect windfalls to savings
- Reduce one discretionary expense

What's your current emergency fund status?`;
    }

    if (message.includes('retire') || message.includes('pension') || message.includes('401k') || message.includes('roth')) {
        return `🏖️ **Retirement Planning**

**Basic Retirement Math:**
• Current Annual Expenses: $${(expenses * 12).toFixed(2)}
• Target Retirement Savings: $${(expenses * 12 * 25).toFixed(2)} (25x rule)
• ${income > 0 ? `Annual Savings Needed: $${(expenses * 12 * 25 / 35).toFixed(2)}` : 'Start by increasing income'}

**Action Steps:**
1. Get employer 401(k) match (free money!)
2. Open IRA with $${Math.min(500, income * 0.1).toFixed(2)} initial deposit
3. Increase contributions by 1% annually
4. Consider target-date funds

**Age-Based Benchmarks:**
- 30s: 1x salary saved
- 40s: 3x salary saved  
- 50s: 6x salary saved
- 60s: 8x salary saved

What retirement questions can I answer?`;
    }

    // General financial advice for any other questions
    const generalResponses = [
        `I understand you're asking about "${userMessage}". That's a great question! 

Based on your current financial picture (Income: $${income.toFixed(2)}, Expenses: $${expenses.toFixed(2)}, Balance: $${balance.toFixed(2)}), I can provide personalized advice. 

What specific aspect would you like me to focus on? I can help with practical strategies and actionable steps.`,

        `Thanks for your question about "${userMessage}"! 

Looking at your numbers, I notice ${balance >= 0 ? 'you have positive cash flow - excellent!' : 'your expenses exceed your income - let me help with that'}. 

I specialize in:
• Budget optimization
• Saving strategies  
• Investment guidance
• Debt management
• Retirement planning

How can I specifically help you with "${userMessage}"?`,

        `"${userMessage}" - interesting topic! 

Your current financial foundation:
• ${transactions.length} transactions recorded
• Monthly cash flow: $${balance.toFixed(2)}
• Savings rate: ${savingsRate}%

I can analyze your situation and provide tailored advice. What specific guidance would you like?`
    ];

    return generalResponses[Math.floor(Math.random() * generalResponses.length)];
}

// Save API key to localStorage
function saveApiKey() {
    const apiKey = document.getElementById('api-key').value;
    if (apiKey) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (currentUser) {
            let users = JSON.parse(localStorage.getItem('users')) || [];
            const userIndex = users.findIndex(u => u.id === currentUser.userId);
            if (userIndex !== -1) {
                if (!users[userIndex].settings) {
                    users[userIndex].settings = {};
                }
                users[userIndex].settings.openaiApiKey = apiKey;
                localStorage.setItem('users', JSON.stringify(users));
                showAlert('API key saved successfully!', 'success');
                document.getElementById('api-key').value = '';
                loadApiKey();
            }
        }
    } else {
        showAlert('Please enter an API key', 'error');
    }
}

// Load API key from localStorage
function loadApiKey() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser) {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const user = users.find(u => u.id === currentUser.userId);
        const apiKeyInput = document.getElementById('api-key');
        if (user && user.settings && user.settings.openaiApiKey && apiKeyInput) {
            apiKeyInput.value = '••••••••••••••••';
        } else if (apiKeyInput) {
            apiKeyInput.value = '';
        }
    }
}

// Get financial data for AI context
function getFinancialDataForAI() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return 'No user data available';
    
    const transactions = JSON.parse(localStorage.getItem(`transactions_${currentUser.userId}`)) || [];
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userData = users.find(u => u.id === currentUser.userId);
    
    // Calculate financial summary
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const expenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const balance = income - expenses;
    
    // Categorize expenses
    const expenseCategories = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expenseCategories[t.category] = (expenseCategories[t.category] || 0) + parseFloat(t.amount);
        });
    
    // Get recent transactions
    const recentTransactions = transactions
        .slice(-5)
        .map(t => `${t.date}: ${t.description} - $${t.amount} (${t.category})`)
        .join('\n');
    
    return `
Financial Summary:
- Total Income: $${income.toFixed(2)}
- Total Expenses: $${expenses.toFixed(2)}
- Balance: $${balance.toFixed(2)}
- Monthly Budget: $${(userData && userData.settings && userData.settings.budget) || 0}

Expense Breakdown:
${Object.entries(expenseCategories)
    .map(([category, amount]) => `- ${category}: $${amount.toFixed(2)}`)
    .join('\n')}

Recent Transactions:
${recentTransactions}
`;
}

// Make AI functions globally available
window.sendMessage = sendMessage;
window.askAI = askAI;
window.saveApiKey = saveApiKey;