
const transactionForm = document.getElementById("transactionForm");

const transactionTitle = document.getElementById("transactionTitle");
const transactionAmount = document.getElementById("transactionAmount");
const transactionType = document.getElementById("transactionType");
const transactionCategory = document.getElementById("transactionCategory");
const transactionDate = document.getElementById("transactionDate");

const transactionList = document.getElementById("transactionList");
const emptyMessage = document.getElementById("emptyMessage");

const totalBalance = document.getElementById("totalBalance");
const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");

const openFormBtn = document.getElementById("openFormBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const expenseChartCanvas = document.getElementById("expenseChart");
const chartEmptyMessage = document.getElementById("chartEmptyMessage");

let transactions = [];
let editingId = null;
let expenseChart = null;


// Load saved transactions
try {
    const savedTransactions = localStorage.getItem(
        "expenseTrackerTransactions"
    );

    transactions = savedTransactions
        ? JSON.parse(savedTransactions)
        : [];

    if (!Array.isArray(transactions)) {
        transactions = [];
    }
} catch (error) {
    transactions = [];
}


// Set today's date
function setTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    transactionDate.value = `${year}-${month}-${day}`;
}

setTodayDate();


// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}


// Save data
function saveTransactions() {
    localStorage.setItem(
        "expenseTrackerTransactions",
        JSON.stringify(transactions)
    );
}


// Update summary cards
function updateSummary() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const balance = income - expense;

    totalIncome.textContent = formatCurrency(income);
    totalExpense.textContent = formatCurrency(expense);
    totalBalance.textContent = formatCurrency(balance);
}


// Create table cell
function createCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}


// Render transaction list
function renderTransactions() {
    transactionList.replaceChildren();

    emptyMessage.style.display =
        transactions.length === 0 ? "block" : "none";

    transactions.forEach(transaction => {
        const row = document.createElement("tr");

        row.appendChild(createCell(transaction.title));
        row.appendChild(createCell(transaction.category));
        row.appendChild(createCell(transaction.date));

        const amountCell = document.createElement("td");

        if (transaction.type === "income") {
            amountCell.textContent =
                "+ " + formatCurrency(transaction.amount);

            amountCell.classList.add("income-text");
        } else {
            amountCell.textContent =
                "- " + formatCurrency(transaction.amount);

            amountCell.classList.add("expense-text");
        }

        row.appendChild(amountCell);

        const actionCell = document.createElement("td");

        // Edit button
        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.className = "action-button edit-button";

        editButton.addEventListener("click", function() {
            editTransaction(transaction.id);
        });

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "action-button delete-button";

        deleteButton.addEventListener("click", function() {
            deleteTransaction(transaction.id);
        });

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        transactionList.appendChild(row);
    });

    updateSummary();
    updateExpenseChart();
}


// Add or update transaction
transactionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = transactionTitle.value.trim();
    const amount = Number(transactionAmount.value);
    const type = transactionType.value;
    const category = transactionCategory.value;
    const date = transactionDate.value;

    if (
        title === "" ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        date === ""
    ) {
        alert("Please enter valid transaction details.");
        return;
    }

    if (editingId !== null) {
        transactions = transactions.map(transaction => {
            if (transaction.id === editingId) {
                return {
                    ...transaction,
                    title,
                    amount,
                    type,
                    category,
                    date
                };
            }

            return transaction;
        });
    } else {
        const newTransaction = {
            id: Date.now().toString() +
                Math.random().toString(16).slice(2),
            title,
            amount,
            type,
            category,
            date
        };

        transactions.unshift(newTransaction);
    }

    saveTransactions();

    resetForm();
    renderTransactions();
});


// Edit transaction
function editTransaction(id) {
    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) {
        return;
    }

    editingId = id;

    transactionTitle.value = transaction.title;
    transactionAmount.value = transaction.amount;
    transactionType.value = transaction.type;
    transactionCategory.value = transaction.category;
    transactionDate.value = transaction.date;

    transactionForm.querySelector(
        'button[type="submit"]'
    ).textContent = "Update Transaction";

    cancelEditBtn.style.display = "inline-block";

    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// Delete transaction
function deleteTransaction(id) {
    const confirmed = confirm(
        "Do you want to delete this transaction?"
    );

    if (!confirmed) {
        return;
    }

    transactions = transactions.filter(
        item => item.id !== id
    );

    saveTransactions();
    renderTransactions();
}


// Reset form
function resetForm() {
    transactionForm.reset();

    editingId = null;

    setTodayDate();

    transactionForm.querySelector(
        'button[type="submit"]'
    ).textContent = "Save Transaction";

    cancelEditBtn.style.display = "none";
}


// Cancel editing
cancelEditBtn.addEventListener("click", function() {
    resetForm();
});


// Open form
openFormBtn.addEventListener("click", function() {
    document.getElementById("addTransaction").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    transactionTitle.focus();
});


// Update expense chart
function updateExpenseChart() {
    const expenseTransactions = transactions.filter(
        item => item.type === "expense"
    );

    const categoryTotals = {};

    expenseTransactions.forEach(transaction => {
        const category = transaction.category;

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            Number(transaction.amount);
    });

    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    // No expenses available
    if (labels.length === 0) {
        chartEmptyMessage.style.display = "block";
        expenseChartCanvas.style.display = "none";

        if (expenseChart) {
            expenseChart.destroy();
            expenseChart = null;
        }

        return;
    }

    chartEmptyMessage.style.display = "none";
    expenseChartCanvas.style.display = "block";

    // Create chart for the first time
    if (!expenseChart) {
        expenseChart = new Chart(expenseChartCanvas, {
            type: "doughnut",

            data: {
                labels: labels,

                datasets: [{
                    label: "Expenses",
                    data: values,

                    backgroundColor: [
                        "#38bdf8",
                        "#4ade80",
                        "#f87171",
                        "#facc15",
                        "#a78bfa",
                        "#fb923c",
                        "#2dd4bf",
                        "#f472b6",
                        "#94a3b8"
                    ],

                    borderColor: "#1e293b",
                    borderWidth: 3
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#cbd5e1",
                            padding: 18
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.raw;

                                return context.label + ": " +
                                    formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });

    } else {
        // Update existing chart
        expenseChart.data.labels = labels;
        expenseChart.data.datasets[0].data = values;

        expenseChart.update();
    }
}


// Initial display
renderTransactions();
