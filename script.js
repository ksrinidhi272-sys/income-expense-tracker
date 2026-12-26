
// GET HTML ELEMENTS
const form = document.getElementById("transaction-form");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");

const incomeDisplay = document.getElementById("total-income");
const expenseDisplay = document.getElementById("total-expense");
const balanceDisplay = document.getElementById("balance");

const transactionList = document.getElementById("transaction-list");
const searchInput = document.getElementById("search-input");
const filterType = document.getElementById("filter-type");
const filterMonth = document.getElementById("filter-month");
const noTransactions = document.getElementById("no-transactions");

const insights = document.getElementById("insights");

// LOAD SAVED TRANSACTIONS
let transactions = JSON.parse(localStorage.getItem("transactions") || "[]");
let editingId = null;

// SET TODAY'S DATE
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

date.value = getToday();

// FORMAT MONEY
function formatMoney(value) {
    return "₹" + Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

// SAVE TRANSACTIONS
function saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
    updateDisplay();
}

// UPDATE DASHBOARD
function updateSummary() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    incomeDisplay.textContent = formatMoney(income);
    expenseDisplay.textContent = formatMoney(expense);
    balanceDisplay.textContent = formatMoney(income - expense);
}

// DISPLAY TRANSACTIONS
function updateDisplay() {
    updateSummary();
    transactionList.innerHTML = "";

    const searchText = searchInput.value.toLowerCase();
    const selectedType = filterType.value;
    const selectedMonth = filterMonth.value;

    const filteredTransactions = transactions.filter(item => {
        const matchesSearch =
            item.description.toLowerCase().includes(searchText) ||
            item.category.toLowerCase().includes(searchText);

        const matchesType =
            selectedType === "all" || item.type === selectedType;

        const matchesMonth =
            selectedMonth === "" || item.date.startsWith(selectedMonth);

        return matchesSearch && matchesType && matchesMonth;
    });

    noTransactions.style.display =
        filteredTransactions.length === 0 ? "block" : "none";

    filteredTransactions.slice().reverse().forEach(item => {
        const li = document.createElement("li");

        const details = document.createElement("div");
        details.className = "transaction-details";

        const title = document.createElement("strong");
        title.textContent = item.description;

        const info = document.createElement("small");
        info.textContent = `${item.category} | ${item.date}`;

        details.append(title, info);

        const money = document.createElement("span");
        money.className = "transaction-money " +
            (item.type === "income" ? "income-text" : "expense-text");

        money.textContent =
            (item.type === "income" ? "+ " : "- ") +
            formatMoney(item.amount);

        // EDIT BUTTON
        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";
        editButton.addEventListener("click", () => editTransaction(item.id));

        // DELETE BUTTON
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.addEventListener("click", () => deleteTransaction(item.id));

        li.append(details, money, editButton, deleteButton);
        transactionList.appendChild(li);
    });

    drawCharts();
    updateSpendingInsights();
}

// ADD OR UPDATE TRANSACTION
form.addEventListener("submit", function(event) {
    event.preventDefault();

    const enteredDescription = description.value.trim();
    const enteredAmount = Number(amount.value);

    if (!enteredDescription || !Number.isFinite(enteredAmount) ||
        enteredAmount <= 0 || !date.value) {
        alert("Please enter valid transaction details!");
        return;
    }

    if (editingId !== null) {
        transactions = transactions.map(item => {
            if (item.id === editingId) {
                return {
                    ...item,
                    description: enteredDescription,
                    amount: enteredAmount,
                    type: type.value,
                    category: category.value,
                    date: date.value
                };
            }
            return item;
        });

        editingId = null;
        document.getElementById("submit-btn").textContent = "Add Transaction";
        document.getElementById("cancel-edit").style.display = "none";
    } else {
        const newTransaction = {
            id: Date.now().toString(),
            description: enteredDescription,
            amount: enteredAmount,
            type: type.value,
            category: category.value,
            date: date.value
        };

        transactions.push(newTransaction);
    }

    saveTransactions();
    form.reset();
    date.value = getToday();
});

// EDIT TRANSACTION
function editTransaction(id) {
    const item = transactions.find(transaction => transaction.id === id);

    if (!item) return;

    description.value = item.description;
    amount.value = item.amount;
    type.value = item.type;
    category.value = item.category;
    date.value = item.date;

    editingId = id;

    document.getElementById("submit-btn").textContent = "Update Transaction";
    document.getElementById("cancel-edit").style.display = "inline-block";

    form.scrollIntoView({ behavior: "smooth" });
}

// CANCEL EDIT
document.getElementById("cancel-edit").addEventListener("click", function() {
    editingId = null;
    form.reset();
    date.value = getToday();

    document.getElementById("submit-btn").textContent = "Add Transaction";
    this.style.display = "none";
});

// DELETE TRANSACTION
function deleteTransaction(id) {
    if (confirm("Are you sure you want to delete this transaction?")) {
        transactions = transactions.filter(item => item.id !== id);
        saveTransactions();

        if (editingId === id) {
            editingId = null;
            form.reset();
            date.value = getToday();
            document.getElementById("submit-btn").textContent = "Add Transaction";
            document.getElementById("cancel-edit").style.display = "none";
        }
    }
}

// SEARCH AND FILTERS
searchInput.addEventListener("input", updateDisplay);
filterType.addEventListener("change", updateDisplay);
filterMonth.addEventListener("change", updateDisplay);


// CHART DRAWING
function drawCharts() {
    drawMonthlyChart();
    drawCategoryChart();
}

// MONTHLY INCOME VS EXPENSE CHART
function drawMonthlyChart() {
    const canvas = document.getElementById("monthly-chart");
    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth;
    const height = 260;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    ctx.clearRect(0, 0, width, height);

    const months = [];

    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);

        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

        months.push({
            key,
            label: d.toLocaleString("en", { month: "short" })
        });
    }

    const values = months.map(month => {
        const monthlyItems = transactions.filter(item =>
            item.date.startsWith(month.key)
        );

        return {
            income: monthlyItems
                .filter(item => item.type === "income")
                .reduce((sum, item) => sum + Number(item.amount), 0),

            expense: monthlyItems
                .filter(item => item.type === "expense")
                .reduce((sum, item) => sum + Number(item.amount), 0)
        };
    });

    const maxValue = Math.max(
        1,
        ...values.flatMap(item => [item.income, item.expense])
    );

    const left = 35;
    const right = 10;
    const top = 25;
    const bottom = 40;
    const chartHeight = height - top - bottom;
    const chartWidth = width - left - right;

    ctx.strokeStyle = "#dddddd";
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, height - bottom);
    ctx.lineTo(width - right, height - bottom);
    ctx.stroke();

    const groupWidth = chartWidth / months.length;
    const barWidth = Math.min(18, groupWidth * 0.28);

    values.forEach((item, index) => {
        const center = left + groupWidth * index + groupWidth / 2;

        const incomeHeight = item.income / maxValue * chartHeight;
        const expenseHeight = item.expense / maxValue * chartHeight;

        ctx.fillStyle = "#16a36a";
        ctx.fillRect(
            center - barWidth - 2,
            height - bottom - incomeHeight,
            barWidth,
            incomeHeight
        );

        ctx.fillStyle = "#e34d59";
        ctx.fillRect(
            center + 2,
            height - bottom - expenseHeight,
            barWidth,
            expenseHeight
        );

        ctx.fillStyle = "#333333";
        ctx.font = "11px Arial";
        ctx.textAlign = "center";
        ctx.fillText(months[index].label, center, height - 15);
    });

    ctx.textAlign = "left";
    ctx.font = "11px Arial";

    ctx.fillStyle = "#16a36a";
    ctx.fillRect(left, 7, 10, 10);
    ctx.fillStyle = "#333";
    ctx.fillText("Income", left + 14, 16);

    ctx.fillStyle = "#e34d59";
    ctx.fillRect(left + 75, 7, 10, 10);
    ctx.fillStyle = "#333";
    ctx.fillText("Expense", left + 89, 16);
}

// CATEGORY-WISE EXPENSE PIE CHART
function drawCategoryChart() {
    const canvas = document.getElementById("category-chart");
    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth;
    const height = 260;

    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    ctx.clearRect(0, 0, width, height);

    const categoryTotals = {};

    transactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) + Number(item.amount);
        });

    const entries = Object.entries(categoryTotals);
    const total = entries.reduce((sum, item) => sum + item[1], 0);

    if (total === 0) {
        ctx.fillStyle = "#777";
        ctx.font = "15px Arial";
        ctx.textAlign = "center";
        ctx.fillText("No expense data available", width / 2, height / 2);
        return;
    }

    const colors = [
        "#5146d8", "#16a36a", "#e34d59", "#f59e0b",
        "#3978d7", "#a855f7", "#0d9488", "#64748b"
    ];

    const centerX = width / 2;
    const centerY = 105;
    const radius = 75;
    let startAngle = -Math.PI / 2;

    entries.forEach((entry, index) => {
        const sliceAngle = (entry[1] / total) * Math.PI * 2;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();

        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();

        startAngle += sliceAngle;
    });

    ctx.font = "11px Arial";
    ctx.textAlign = "left";

    entries.forEach((entry, index) => {
        const x = 15 + (index % 2) * (width / 2);
        const y = 210 + Math.floor(index / 2) * 18;

        if (y > height - 5) return;

        ctx.fillStyle = colors[index % colors.length];
        ctx.fillRect(x, y - 9, 10, 10);

        ctx.fillStyle = "#333";
        ctx.fillText(entry[0], x + 15, y);
    });
}

// SAVINGS GOAL TRACKER
const goalName = document.getElementById("goal-name");
const goalAmount = document.getElementById("goal-amount");
const savedAmount = document.getElementById("saved-amount");

function displaySavingsGoal() {
    const goal = JSON.parse(localStorage.getItem("savingsGoal") || "null");

    if (!goal) {
        document.getElementById("display-goal-name").textContent =
            "Your Savings Goal";
        document.getElementById("display-target").textContent = "0";
        document.getElementById("display-saved").textContent = "0";
        document.getElementById("display-remaining").textContent = "0";
        document.getElementById("savings-progress").style.width = "0%";
        document.getElementById("progress-text").textContent = "0% Completed";
        return;
    }

    const percentage = Math.min((goal.saved / goal.target) * 100, 100);

    document.getElementById("display-goal-name").textContent = goal.name;
    document.getElementById("display-target").textContent =
        Number(goal.target).toLocaleString("en-IN");
    document.getElementById("display-saved").textContent =
        Number(goal.saved).toLocaleString("en-IN");
    document.getElementById("display-remaining").textContent =
        Math.max(goal.target - goal.saved, 0).toLocaleString("en-IN");

    document.getElementById("savings-progress").style.width =
        percentage + "%";

    document.getElementById("progress-text").textContent =
        Math.round(percentage) + "% Completed";
}

// SAVE GOAL
document.getElementById("save-goal-btn").addEventListener("click", function() {
    const name = goalName.value.trim();
    const target = Number(goalAmount.value);
    const saved = Number(savedAmount.value);

    if (!name || !Number.isFinite(target) || !Number.isFinite(saved) ||
        target <= 0 || saved < 0 || saved > target) {
        alert("Please enter valid savings details!");
        return;
    }

    const goal = { name, target, saved };

    localStorage.setItem("savingsGoal", JSON.stringify(goal));

    displaySavingsGoal();

    alert("Savings goal saved successfully!");

    goalName.value = "";
    goalAmount.value = "";
    savedAmount.value = "";
});


// SMART SPENDING INSIGHTS
function updateSpendingInsights() {
    const today = new Date();
    const currentMonth =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

    const monthlyTransactions = transactions.filter(item =>
        item.date.startsWith(currentMonth)
    );

    const monthlyIncome = monthlyTransactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const monthlyExpense = monthlyTransactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const categoryTotals = {};

    monthlyTransactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) + Number(item.amount);
        });

    const highestCategory = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])[0];

    insights.innerHTML = "";

    function addInsight(message) {
        const p = document.createElement("p");
        p.textContent = message;
        insights.appendChild(p);
    }

    if (monthlyTransactions.length === 0) {
        addInsight("No transactions recorded this month. Start adding transactions!");
        return;
    }

    addInsight("Monthly Income: " + formatMoney(monthlyIncome));
    addInsight("Monthly Expense: " + formatMoney(monthlyExpense));

    if (highestCategory) {
        addInsight(
            "Highest Spending Category: " + highestCategory[0] +
            " (" + formatMoney(highestCategory[1]) + ")"
        );
    } else {
        addInsight("No expenses recorded this month.");
    }

    if (monthlyExpense > monthlyIncome) {
        addInsight("⚠️ Alert: Your expenses are higher than your income!");
    } else {
        addInsight("✅ Good! Your income is higher than or equal to your expenses.");
    }

    if (monthlyIncome > monthlyExpense) {
        addInsight(
            "💡 Saving Suggestion: You can save " +
            formatMoney(monthlyIncome - monthlyExpense) +
            " this month if you maintain this spending."
        );
    } else if (monthlyIncome > 0) {
        addInsight("💡 Try reducing unnecessary expenses to improve your savings.");
    } else {
        addInsight("💡 Add your income details to get a better saving suggestion.");
    }
}


// UPDATE WHEN WINDOW RESIZES
window.addEventListener("resize", drawCharts);

// INITIAL DISPLAY
updateDisplay();
displaySavingsGoal();
