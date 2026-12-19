
const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Frontend files
app.use(express.static(__dirname));

// Expenses file
const DATA_FILE = path.join(__dirname, "expenses.json");

// Ensure expenses file exists
function readExpenses() {
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, "[]");
    }

    const data = fs.readFileSync(DATA_FILE, "utf8");

    return JSON.parse(data || "[]");
}

// Save expenses
function saveExpenses(expenses) {
    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(expenses, null, 2)
    );
}

// Validate expense
function validateExpense(body) {
    const validCategories = [
        "Food",
        "Travel",
        "Shopping",
        "Education",
        "Other"
    ];

    const validDate =
        typeof body.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(body.date) &&
        !Number.isNaN(Date.parse(body.date + "T00:00:00"));

    return (
        typeof body.name === "string" &&
        body.name.trim().length > 0 &&
        body.name.trim().length <= 100 &&
        Number.isFinite(Number(body.amount)) &&
        Number(body.amount) > 0 &&
        validCategories.includes(body.category) &&
        validDate
    );
}

// Test Route
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Get All Expenses
app.get("/expenses", (req, res) => {
    try {
        const expenses = readExpenses();
        res.json(expenses);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not read expenses"
        });
    }
});

// Add New Expense
app.post("/expenses", (req, res) => {
    try {
        if (!validateExpense(req.body)) {
            return res.status(400).json({
                message: "Invalid expense details"
            });
        }

        const expenses = readExpenses();

        const newExpense = {
            id: Date.now(),
            name: req.body.name.trim(),
            amount: Number(req.body.amount),
            category: req.body.category,
            date: req.body.date
        };

        expenses.push(newExpense);
        saveExpenses(expenses);

        res.status(201).json({
            message: "Expense added successfully!",
            expense: newExpense
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not add expense"
        });
    }
});

// Delete Expense
app.delete("/expenses/:id", (req, res) => {
    try {
        const expenses = readExpenses();
        const id = Number(req.params.id);

        const updatedExpenses = expenses.filter(
            expense => expense.id !== id
        );

        if (updatedExpenses.length === expenses.length) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        saveExpenses(updatedExpenses);

        res.json({
            message: "Expense deleted successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not delete expense"
        });
    }
});

// Edit Expense
app.put("/expenses/:id", (req, res) => {
    try {
        if (!validateExpense(req.body)) {
            return res.status(400).json({
                message: "Invalid expense details"
            });
        }

        const expenses = readExpenses();
        const id = Number(req.params.id);

        const expense = expenses.find(
            item => item.id === id
        );

        if (!expense) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        expense.name = req.body.name.trim();
        expense.amount = Number(req.body.amount);
        expense.category = req.body.category;
        expense.date = req.body.date;

        saveExpenses(expenses);

        res.json({
            message: "Expense updated successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not update expense"
        });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log("Spend Smart server running on port " + PORT);
});
