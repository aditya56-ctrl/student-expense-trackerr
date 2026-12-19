
const form = document.getElementById("expenseForm");
const expenseList = document.getElementById("expenseList");
const totalAmount = document.getElementById("totalAmount");
const categorySummary = document.getElementById("categorySummary");
const expenseDate = document.getElementById("expenseDate");

const monthlyBudget = document.getElementById("monthlyBudget");
const saveBudget = document.getElementById("saveBudget");
const searchExpense = document.getElementById("searchExpense");
const filterCategory = document.getElementById("filterCategory");
const filterMonth = document.getElementById("filterMonth");

const budgetAmount = document.getElementById("budgetAmount");
const budgetSpent = document.getElementById("budgetSpent");
const remainingBudget = document.getElementById("remainingBudget");
const budgetProgress = document.getElementById("budgetProgress");
const budgetMessage = document.getElementById("budgetMessage");

const overviewTotal = document.getElementById("overviewTotal");
const overviewMonthly = document.getElementById("overviewMonthly");
const overviewHighestCategory = document.getElementById("overviewHighestCategory");

const averageSpending = document.getElementById("averageSpending");
const highestExpense = document.getElementById("highestExpense");
const totalTransactions = document.getElementById("totalTransactions");
const highestSpendingDay = document.getElementById("highestSpendingDay");

let allExpenses = [];
let categoryChart = null;
let monthlyChart = null;

const categoryNames = ["Food", "Travel", "Shopping", "Education", "Other"];

function getTodayDate() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getCurrentMonth() {
    return getTodayDate().slice(0, 7);
}

// Monthly Budget
function loadBudget() {
    const key = "spendSmartBudget_" + getCurrentMonth();
    const savedBudget = localStorage.getItem(key);

    monthlyBudget.value = savedBudget || "";
    updateBudget();
}

saveBudget.addEventListener("click", () => {
    const amount = Number(monthlyBudget.value);

    if (!monthlyBudget.value || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid budget!");
        return;
    }

    const key = "spendSmartBudget_" + getCurrentMonth();
    localStorage.setItem(key, amount);

    updateBudget();
    alert("Budget saved successfully!");
});

function updateBudget() {
    const key = "spendSmartBudget_" + getCurrentMonth();
    const budget = Number(localStorage.getItem(key)) || 0;

    const currentMonthExpenses = allExpenses.filter(expense =>
        expense.date && expense.date.startsWith(getCurrentMonth())
    );

    const spent = currentMonthExpenses.reduce(
        (sum, expense) => sum + Number(expense.amount), 0
    );

    const remaining = budget - spent;

    budgetAmount.textContent = budget.toFixed(2);
    budgetSpent.textContent = spent.toFixed(2);
    remainingBudget.textContent = remaining.toFixed(2);

    const percentage = budget > 0 ? (spent / budget) * 100 : 0;

    budgetProgress.style.width = Math.min(percentage, 100) + "%";

    if (percentage >= 100) {
        budgetProgress.style.background = "#ef4444";
        budgetMessage.textContent = "You have exceeded your budget!";
    } else if (percentage >= 80) {
        budgetProgress.style.background = "#f59e0b";
        budgetMessage.textContent = "You are close to your budget limit!";
    } else {
        budgetProgress.style.background = "#22d3ee";
        budgetMessage.textContent = "You are managing your budget well!";
    }

    // Dashboard Overview
    const overallTotal = allExpenses.reduce(
        (sum, expense) => sum + Number(expense.amount), 0
    );

    overviewTotal.textContent = overallTotal.toFixed(2);
    overviewMonthly.textContent = spent.toFixed(2);

    const categoryTotals = {};

    allExpenses.forEach(expense => {
        categoryTotals[expense.category] =
            (categoryTotals[expense.category] || 0) + Number(expense.amount);
    });

    const highestCategory = Object.keys(categoryTotals).sort(
        (a, b) => categoryTotals[b] - categoryTotals[a]
    )[0];

    overviewHighestCategory.textContent = highestCategory || "None";

    updateInsights();
}

// Expense Insights
function updateInsights() {
    const total = allExpenses.reduce(
        (sum, expense) => sum + Number(expense.amount), 0
    );

    const dailyTotals = {};

    allExpenses.forEach(expense => {
        dailyTotals[expense.date] =
            (dailyTotals[expense.date] || 0) + Number(expense.amount);
    });

    const days = Object.keys(dailyTotals);

    const average = days.length > 0 ? total / days.length : 0;

    averageSpending.textContent = average.toFixed(2);
    totalTransactions.textContent = allExpenses.length;

    if (allExpenses.length > 0) {
        const maxExpense = allExpenses.reduce((max, expense) =>
            Number(expense.amount) > Number(max.amount) ? expense : max
        );

        highestExpense.textContent = Number(maxExpense.amount).toFixed(2);
    } else {
        highestExpense.textContent = "0.00";
    }

    let maxDay = null;
    let maxDayAmount = 0;

    Object.keys(dailyTotals).forEach(day => {
        if (dailyTotals[day] > maxDayAmount) {
            maxDayAmount = dailyTotals[day];
            maxDay = day;
        }
    });

    highestSpendingDay.textContent = maxDay ? formatDate(maxDay) : "None";
}

// Load Expenses
async function loadExpenses() {
    try {
        const response = await fetch("/expenses");

        if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            throw new Error(result.message || "Could not load expenses");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid expenses data received from server");
        }

        allExpenses = data;

        displayExpenses();
        updateBudget();
        updateCharts();

        return true;

    } catch (error) {
        console.error("Load Expenses Error:", error);
        alert("Unable to load expenses: " + error.message);
        return false;
    }
}

// Display Expenses
function displayExpenses() {
    expenseList.innerHTML = "";

    const searchText = searchExpense.value.toLowerCase();
    const selectedCategory = filterCategory.value;
    const selectedMonth = filterMonth.value;

    const filteredExpenses = allExpenses.filter(expense => {
        const matchesSearch = expense.name.toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "All" ||
            expense.category === selectedCategory;

        const matchesMonth =
            selectedMonth === "" ||
            expense.date.startsWith(selectedMonth);

        return matchesSearch && matchesCategory && matchesMonth;
    });

    let total = 0;

    filteredExpenses.forEach(expense => {
        total += Number(expense.amount);

        const expenseCard = document.createElement("div");
        expenseCard.className = "expense-card";

        const details = document.createElement("div");
        details.className = "expense-details";

        const name = document.createElement("h3");
        name.textContent = expense.name;

        const info = document.createElement("p");
        info.textContent =
            `${expense.category} | ${formatDate(expense.date)}`;

        const amount = document.createElement("h3");
        amount.textContent = `₹${Number(expense.amount).toFixed(2)}`;

        details.append(name, info, amount);

        const actions = document.createElement("div");
        actions.className = "expense-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editExpense(expense.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteExpense(expense.id));

        actions.append(editButton, deleteButton);
        expenseCard.append(details, actions);

        expenseList.appendChild(expenseCard);
    });

    if (filteredExpenses.length === 0) {
        expenseList.textContent = "No expenses found.";
    }

    totalAmount.textContent = total.toFixed(2);

    updateCategorySummary(filteredExpenses);
}

// Category Summary
function updateCategorySummary(expenses) {
    categorySummary.innerHTML = "";

    const totals = {};

    categoryNames.forEach(category => {
        totals[category] = 0;
    });

    expenses.forEach(expense => {
        totals[expense.category] =
            (totals[expense.category] || 0) + Number(expense.amount);
    });

    categoryNames.forEach(category => {
        const box = document.createElement("div");
        box.className = "category-box";

        const heading = document.createElement("h3");
        heading.textContent = category;

        const amount = document.createElement("p");
        amount.textContent = "₹" + totals[category].toFixed(2);

        box.append(heading, amount);
        categorySummary.appendChild(box);
    });
}

// Add Expense
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const expense = {
        name: document.getElementById("expenseName").value.trim(),
        amount: Number(document.getElementById("expenseAmount").value),
        category: document.getElementById("expenseCategory").value,
        date: expenseDate.value
    };

    if (
        !expense.name ||
        !Number.isFinite(expense.amount) ||
        expense.amount <= 0 ||
        !categoryNames.includes(expense.category) ||
        !expense.date
    ) {
        alert("Please enter valid expense details!");
        return;
    }

    try {
        const response = await fetch("/expenses", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(expense)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to add expense");
        }

        alert("Expense added successfully!");

        form.reset();
        expenseDate.value = getTodayDate();

        await loadExpenses();

    } catch (error) {
        console.error("Add Expense Error:", error);
        alert("Error: " + error.message);
    }
});

// Edit Expense
async function editExpense(id) {
    const expense = allExpenses.find(item => String(item.id) === String(id));

    if (!expense) return;

    const newName = prompt("Enter expense name:", expense.name);
    if (newName === null) return;

    const newAmount = prompt("Enter amount:", expense.amount);
    if (newAmount === null) return;

    const newCategory = prompt(
        "Enter category (Food, Travel, Shopping, Education, Other):",
        expense.category
    );
    if (newCategory === null) return;

    const newDate = prompt("Enter date (YYYY-MM-DD):", expense.date);
    if (newDate === null) return;

    if (
        !newName.trim() ||
        !Number.isFinite(Number(newAmount)) ||
        Number(newAmount) <= 0 ||
        !categoryNames.includes(newCategory) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(newDate) ||
        Number.isNaN(Date.parse(newDate + "T00:00:00"))
    ) {
        alert("Invalid expense details!");
        return;
    }

    try {
        const response = await fetch(`/expenses/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: newName.trim(),
                amount: Number(newAmount),
                category: newCategory,
                date: newDate
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to edit expense");
        }

        await loadExpenses();
        alert("Expense updated successfully!");

    } catch (error) {
        console.error("Edit Expense Error:", error);
        alert("Error: " + error.message);
    }
}

// Delete Expense
async function deleteExpense(id) {
    if (!confirm("Are you sure you want to delete this expense?")) {
        return;
    }

    try {
        const response = await fetch(`/expenses/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete expense");
        }

        await loadExpenses();

    } catch (error) {
        console.error("Delete Expense Error:", error);
        alert("Error: " + error.message);
    }
}

// Charts
function updateCharts() {
    const categoryCanvas = document.getElementById("categoryChart");
    const monthlyCanvas = document.getElementById("monthlyChart");

    if (!categoryCanvas || !monthlyCanvas || typeof Chart === "undefined") {
        console.error("Chart.js or chart canvas is missing.");
        return;
    }

    const currentMonthExpenses = allExpenses.filter(expense =>
        expense.date && expense.date.startsWith(getCurrentMonth())
    );

    const categoryTotals = {};

    categoryNames.forEach(category => {
        categoryTotals[category] = 0;
    });

    currentMonthExpenses.forEach(expense => {
        categoryTotals[expense.category] =
            (categoryTotals[expense.category] || 0) + Number(expense.amount);
    });

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(categoryCanvas, {
        type: "pie",
        data: {
            labels: categoryNames,
            datasets: [{
                data: categoryNames.map(category => categoryTotals[category])
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });

    // Monthly Bar Chart
    const monthlyTotals = {};

    allExpenses.forEach(expense => {
        const month = expense.date.slice(0, 7);

        monthlyTotals[month] =
            (monthlyTotals[month] || 0) + Number(expense.amount);
    });

    const lastSixMonths = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        const month = date.getFullYear() + "-" +
            String(date.getMonth() + 1).padStart(2, "0");

        lastSixMonths.push(month);
    }

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    monthlyChart = new Chart(monthlyCanvas, {
        type: "bar",
        data: {
            labels: lastSixMonths,
            datasets: [{
                label: "Monthly Expenses",
                data: lastSixMonths.map(month => monthlyTotals[month] || 0),
                backgroundColor: "#22d3ee",
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Search and Filters
searchExpense.addEventListener("input", displayExpenses);
filterCategory.addEventListener("change", displayExpenses);
filterMonth.addEventListener("change", displayExpenses);

// CSV Download
document.getElementById("downloadCSV").addEventListener("click", () => {
    const searchText = searchExpense.value.toLowerCase();
    const selectedCategory = filterCategory.value;
    const selectedMonth = filterMonth.value;

    const filteredExpenses = allExpenses.filter(expense => {
        return (
            expense.name.toLowerCase().includes(searchText) &&
            (selectedCategory === "All" || expense.category === selectedCategory) &&
            (selectedMonth === "" || expense.date.startsWith(selectedMonth))
        );
    });

    if (filteredExpenses.length === 0) {
        alert("No expenses available to download!");
        return;
    }

    let csv = "Name,Amount,Category,Date\n";

    filteredExpenses.forEach(expense => {
        const safeName = `"${String(expense.name).replace(/"/g, '""')}"`;
        csv += `${safeName},${expense.amount},${expense.category},${expense.date}\n`;
    });

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "spend-smart-expenses.csv";
    link.click();

    URL.revokeObjectURL(url);
});

// Initial Setup
expenseDate.value = getTodayDate();
loadBudget();
loadExpenses();
