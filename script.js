let expenses = JSON.parse(localStorage.getItem('expenses')) || [];
let budgets = JSON.parse(localStorage.getItem('budgets')) || {};
let currentMonth = new Date().toISOString().slice(0, 7);
let chart;

const categories = [
    'Grocery', 'Meat', 'Vegetable', 'Fruits',
    'Cylinder', 'School Fees', 'Electricity Bill',
    'Shopping', 'Others'
];

function saveData() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
    localStorage.setItem('budgets', JSON.stringify(budgets));
}

function getFilteredExpenses() {
    return expenses.filter(exp => exp.date.slice(0, 7) === currentMonth);
}

function initBudgets() {
    const div = document.getElementById('budget-inputs');
    div.innerHTML = '';

    if (!budgets[currentMonth]) budgets[currentMonth] = {};

    categories.forEach(cat => {
        const input = document.createElement('input');
        input.type = "number";
        input.placeholder = `${cat} Budget`;
        input.value = budgets[currentMonth][cat] || '';
        input.dataset.category = cat;
        div.appendChild(input);
    });
}

function saveBudgets() {
    const inputs = document.querySelectorAll('#budget-inputs input');

    budgets[currentMonth] = {};

    inputs.forEach(input => {
        budgets[currentMonth][input.dataset.category] =
            parseFloat(input.value) || 0;
    });

    saveData();
    updateSummary();
}

function updateTable() {
    const tbody = document.getElementById('transaction-list');
    tbody.innerHTML = '';

    getFilteredExpenses().forEach(exp => {
        const index = expenses.indexOf(exp);

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${exp.date}</td>
            <td>${exp.desc}</td>
            <td>${exp.category}</td>
            <td>${exp.amount.toFixed(2)}</td>
            <td><button onclick="deleteTransaction(${index})">Delete</button></td>
        `;

        tbody.appendChild(row);
    });
}

function updateSummary() {
    const filtered = getFilteredExpenses();
    const total = filtered.reduce((sum, e) => sum + e.amount, 0);

    document.getElementById('total-expenses').textContent = total.toFixed(2);

    const categoryTotals = {};
    filtered.forEach(e => {
        categoryTotals[e.category] =
            (categoryTotals[e.category] || 0) + e.amount;
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    if (chart) chart.destroy();

    chart = new Chart(document.getElementById('pie-chart'), {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#FF6384','#36A2EB','#FFCE56',
                    '#4BC0C0','#9966FF','#FF9F40',
                    '#E7E9ED','#C9CBCF','#F9C802'
                ]
            }]
        }
    });

    const summaryDiv = document.getElementById('budget-summary');
    summaryDiv.innerHTML = '';

    categories.forEach(cat => {
        const spent = categoryTotals[cat] || 0;
        const budget = budgets[currentMonth]?.[cat] || 0;
        const remaining = budget - spent;

        const p = document.createElement('p');
        p.textContent =
            `${cat}: Spent ₹${spent.toFixed(2)} / Budget ₹${budget.toFixed(2)} / Remaining ₹${remaining.toFixed(2)}`;

        p.style.color = remaining < 0 ? 'red' : 'green';
        summaryDiv.appendChild(p);
    });
}

function addManualTransaction() {
    const date = document.getElementById('manual-date').value;
    const desc = document.getElementById('manual-desc').value.trim();
    const amount = parseFloat(document.getElementById('manual-amount').value);
    const category = document.getElementById('manual-category').value;

    if (!date || !desc || isNaN(amount) || amount <= 0 || !category) {
        alert("Please fill all fields correctly.");
        return;
    }

    if (date.slice(0, 7) !== currentMonth) {
        alert("Date must match selected month.");
        return;
    }

    expenses.push({ date, desc, amount, category });

    saveData();
    updateTable();
    updateSummary();

    document.getElementById('manual-desc').value = '';
    document.getElementById('manual-amount').value = '';
    document.getElementById('manual-category').value = '';
}

function deleteTransaction(index) {
    expenses.splice(index, 1);
    saveData();
    updateTable();
    updateSummary();
}

function clearAll() {
    if (confirm("Clear all data?")) {
        expenses = [];
        budgets = {};
        saveData();
        initBudgets();
        updateTable();
        updateSummary();
    }
}

document.getElementById('selected-month').addEventListener('change', function() {
    currentMonth = this.value;
    document.getElementById('manual-date').value = currentMonth + "-01";
    initBudgets();
    updateTable();
    updateSummary();
});

document.getElementById('selected-month').value = currentMonth;
document.getElementById('manual-date').value = new Date().toISOString().slice(0, 10);

initBudgets();
updateTable();
updateSummary();