// Storage key for localStorage
const STORAGE_KEY = 'subscriptions';

// Get subscriptions from localStorage
function getSubscriptions() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// Save subscriptions to localStorage
function saveSubscriptions(subscriptions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
}

// Calculate days until next payment
function getDaysUntil(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const paymentDate = new Date(dateString);
    paymentDate.setHours(0, 0, 0, 0);
    const diffTime = paymentDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Calculate monthly cost from any billing cycle
function calculateMonthlyCost(cost, billingCycle) {
    switch(billingCycle) {
        case 'weekly':
            return cost * 52 / 12;
        case 'yearly':
            return cost / 12;
        case 'monthly':
        default:
            return cost;
    }
}

// Update statistics
function updateStats() {
    const subscriptions = getSubscriptions();
    const totalSubs = subscriptions.length;
    
    let monthlyTotal = 0;
    subscriptions.forEach(sub => {
        monthlyTotal += calculateMonthlyCost(parseFloat(sub.cost), sub.billingCycle);
    });
    
    const yearlyTotal = monthlyTotal * 12;
    
    document.getElementById('totalSubs').textContent = totalSubs;
    document.getElementById('monthlyCost').textContent = `$${monthlyTotal.toFixed(2)}`;
    document.getElementById('yearlyCost').textContent = `$${yearlyTotal.toFixed(2)}`;
}

// Render subscriptions list
function renderSubscriptions(filter = 'all') {
    const subscriptions = getSubscriptions();
    const listContainer = document.getElementById('subscriptionsList');
    
    // Filter subscriptions
    const filteredSubs = filter === 'all' 
        ? subscriptions 
        : subscriptions.filter(sub => sub.category === filter);
    
    if (filteredSubs.length === 0) {
        listContainer.innerHTML = '<p class="empty-state">No subscriptions found.</p>';
        return;
    }
    
    // Sort by next payment date
    filteredSubs.sort((a, b) => new Date(a.nextPayment) - new Date(b.nextPayment));
    
    listContainer.innerHTML = filteredSubs.map(sub => {
        const daysUntil = getDaysUntil(sub.nextPayment);
        let daysText = '';
        let daysClass = '';
        
        if (daysUntil < 0) {
            daysText = `${Math.abs(daysUntil)} days overdue`;
            daysClass = 'overdue';
        } else if (daysUntil === 0) {
            daysText = 'Due today';
            daysClass = 'due-soon';
        } else if (daysUntil === 1) {
            daysText = 'Due tomorrow';
            daysClass = 'due-soon';
        } else if (daysUntil <= 7) {
            daysText = `Due in ${daysUntil} days`;
            daysClass = 'due-soon';
        } else {
            daysText = `Due in ${daysUntil} days`;
            daysClass = 'days-until';
        }
        
        return `
            <div class="subscription-card" data-id="${sub.id}">
                <div class="subscription-info">
                    <h3>${sub.serviceName}</h3>
                    <div class="subscription-details">
                        <div class="detail-item">
                            <strong>Cost:</strong> $${parseFloat(sub.cost).toFixed(2)} / ${sub.billingCycle}
                        </div>
                        <div class="detail-item">
                            <strong>Next Payment:</strong> ${formatDate(sub.nextPayment)}
                        </div>
                        <div class="detail-item ${daysClass}">
                            ${daysText}
                        </div>
                        <span class="category-badge">${sub.category}</span>
                    </div>
                </div>
                <div class="subscription-actions">
                    <button class="btn-delete" onclick="deleteSubscription('${sub.id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// Add new subscription
function addSubscription(event) {
    event.preventDefault();
    
    const subscription = {
        id: Date.now().toString(),
        serviceName: document.getElementById('serviceName').value,
        cost: document.getElementById('cost').value,
        billingCycle: document.getElementById('billingCycle').value,
        nextPayment: document.getElementById('nextPayment').value,
        category: document.getElementById('category').value
    };
    
    const subscriptions = getSubscriptions();
    subscriptions.push(subscription);
    saveSubscriptions(subscriptions);
    
    // Reset form
    event.target.reset();
    
    // Update display
    renderSubscriptions();
    updateStats();
}

// Delete subscription
function deleteSubscription(id) {
    if (confirm('Are you sure you want to delete this subscription?')) {
        let subscriptions = getSubscriptions();
        subscriptions = subscriptions.filter(sub => sub.id !== id);
        saveSubscriptions(subscriptions);
        
        renderSubscriptions();
        updateStats();
    }
}

// Set up filter buttons
function setupFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            
            // Add active class to clicked button
            button.classList.add('active');
            
            // Render filtered subscriptions
            const filter = button.dataset.filter;
            renderSubscriptions(filter);
        });
    });
}

// Set default date to today
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('nextPayment').value = today;
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('subscriptionForm').addEventListener('submit', addSubscription);
    setDefaultDate();
    setupFilters();
    renderSubscriptions();
    updateStats();
});

// Make deleteSubscription available globally
window.deleteSubscription = deleteSubscription;
