// ======================
// Global Variables
// ======================

let salary = 0;
let expenses = [];
let currentCurrency = "INR";

const exchangeRates = {
    INR: 1,
    USD: 0.012,
    EUR: 0.011,
    GBP: 0.0094
};

const currencySymbols = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£"
};
let chart = null;

// ======================
// DOM Elements
// ======================

const financeForm = document.getElementById("financeForm");
const salaryInput = document.getElementById("salary");
const expenseNameInput = document.getElementById("expenseName");
const expenseAmountInput = document.getElementById("expenseAmount");

const salaryDisplay = document.getElementById("salaryDisplay");
const balanceDisplay = document.getElementById("balanceDisplay");
const expenseList = document.getElementById("expenseList");
const errorMsg = document.getElementById("errorMsg");
const warningBanner = document.getElementById("warningBanner");

const currencySelect = document.getElementById("currencySelect");
const downloadPdfBtn = document.getElementById("downloadPdf");

// ======================
// Local Storage
// ======================

function saveData() {
    localStorage.setItem("salary", salary);
    localStorage.setItem("expenses", JSON.stringify(expenses));
}

function loadData() {
    salary = Number(localStorage.getItem("salary")) || 0;

    expenses =
        JSON.parse(localStorage.getItem("expenses")) || [];

    renderUI();
}

// ======================
// Validation
// ======================

function showError(message) {
    errorMsg.textContent = message;

    setTimeout(() => {
        errorMsg.textContent = "";
    }, 3000);
}


function validateInputs(
    salaryValue,
    expenseName,
    expenseAmount
) {
    if (
        salaryValue === "" ||
        expenseName.trim() === "" ||
        expenseAmount === ""
    ) {
        showError("All fields are required.");
        return false;
    }

    if (
        Number(salaryValue) < 0 ||
        Number(expenseAmount) < 0
    ) {
        showError("Negative values are not allowed.");
        return false;
    }

    if (
        Number(expenseAmount) >
        calculateBalance() &&
        salary > 0
    ) {
        showError(
            "Expense exceeds remaining balance."
        );
        return false;
    }

    return true;
}



// ======================
// Calculations
// ======================

function getTotalExpenses() {
    return expenses.reduce(
        (total, expense) => total + expense.amount,
        0
    );
}

function convertAmount(amount) {
    return amount * exchangeRates[currentCurrency];
}

function calculateBalance() {
    return salary - getTotalExpenses();
}

// ======================
// Threshold Alert
// ======================

function checkThreshold(balance) {
    if (salary === 0) {
        warningBanner.style.display = "none";
        balanceDisplay.classList.remove("low-balance");
        return;
    }

    if (balance <= salary * 0.1) {
        warningBanner.style.display = "block";

        warningBanner.textContent =
            "⚠️ Warning: Remaining balance is below 10% of salary!";

        balanceDisplay.classList.add("low-balance");
    } else {
        warningBanner.style.display = "none";

        balanceDisplay.classList.remove("low-balance");
    }
}

// ======================
// Expense Operations
// ======================

function addExpense(name, amount) {
    expenses.push({
        id: Date.now(),
        name,
        amount
    });

    saveData();
    renderUI();
}

function deleteExpense(id) {
    expenses = expenses.filter(
        expense => expense.id !== id
    );

    saveData();
    renderUI();
}

// ======================
// Render Expense List
// ======================

function renderExpenses() {
    expenseList.innerHTML = "";

    expenses.forEach(expense => {
        const li = document.createElement("li");

        li.innerHTML = `
            <span>
                ${expense.name} - 
${currencySymbols[currentCurrency]}
${convertAmount(expense.amount).toFixed(2)}
            </span>

            <button
                class="delete-btn"
                onclick="deleteExpense(${expense.id})"
            >
                Delete
            </button>
        `;

        expenseList.appendChild(li);
    });
}

// ======================
// Chart.js
// ======================

let salaryChart = null;
let breakdownChart = null;
Chart.register(ChartDataLabels);

function renderChart() {

    const totalExpenses = getTotalExpenses();
    const balance = calculateBalance();

    const textColor =
        document.body.classList.contains(
            "dark-theme"
        )
            ? "#f8fafc"
            : "#333";

    // Different colors for categories
    const colors = [
        "#2563eb",
        "#dc2626",
        "#059669",
        "#d97706",
        "#7c3aed",
        "#0f766e",
        "#ea580c",
        "#0891b2"

    ];

    // =====================
    // Chart 1
    // Salary vs Expenses
    // =====================

    const salaryCtx =
        document.getElementById(
            "salaryExpenseChart"
        );

    if (salaryChart) {
        salaryChart.destroy();
    }

    salaryChart = new Chart(
        salaryCtx,
        {
            type: "pie",

            data: {
                   labels: [
                           "Total Expenses",
                           "Remaining Balance"
                           ],

                   datasets: [{
                             data: [
                                   convertAmount(totalExpenses),
                                   convertAmount(balance)
                                   ],

        backgroundColor: [
            "#3062f9",
            "#9e22d7"
        ]
    }]
},

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
    display: true,
    position: "right",

    labels: {
        font: {
            size: 14
        },

        generateLabels: function(chart) {

            const data = chart.data.datasets[0].data;
            const labels = chart.data.labels;

            const total =
                data.reduce((a,b)=>a+b,0);

            return labels.map((label,index)=>{

                const value = data[index];

                const percentage =
                    ((value/total)*100)
                    .toFixed(1);

                return {
                    text: `${label} (${percentage}%)`,
                    fillStyle: chart.data.datasets[0].backgroundColor[index],
                    strokeStyle: chart.data.datasets[0].backgroundColor[index],
                    index: index
                };
            });
        }
    }
},

                    datalabels: {
                        color: "#fff",

                        font: {
                            weight: "bold",
                            size: 18
                        },

                        formatter: (value, context) => {
                            const data = context.chart.data.datasets[0].data;
                            const total = data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return percentage + "%";
                        }
                    }
                }
            }
        }
    );


    // =====================
    // Chart 2
    // Expense Breakdown
    // =====================

    const breakdownCtx =
        document.getElementById(
            "expenseBreakdownChart"
        );

    if (breakdownChart) {
        breakdownChart.destroy();
    }

    const labels =
        expenses.map(
            expense => expense.name
        );

    const amounts =
        expenses.map(
           expense =>
        convertAmount(expense.amount)
        );

    breakdownChart = new Chart(
        breakdownCtx,
        {
            type: "pie",

            data: {
                labels: labels,

                datasets: [{
                    data: amounts,

                    backgroundColor:
                        colors.slice(
                            0,
                            expenses.length
                        )
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                   legend: {
    display: true,
    position: "right",

    labels: {
        font: {
            size: 14
        },

        generateLabels: function(chart) {

            const data = chart.data.datasets[0].data;
            const labels = chart.data.labels;

            const total =
                data.reduce((a,b)=>a+b,0);

            return labels.map((label,index)=>{

                const value = data[index];

                const percentage =
                    ((value/total)*100)
                    .toFixed(1);

                return {
                    text: `${label} (${percentage}%)`,
                    fillStyle: chart.data.datasets[0].backgroundColor[index],
                    strokeStyle: chart.data.datasets[0].backgroundColor[index],
                    index: index
                };
            });
        }
    }
},

                    datalabels: {
                        color: "#ffffff",

                        font: {
                            size: 14,
                            weight: "bold"
                        },

                        formatter: (value,context) => {
                            const data =
                                context.chart.data.datasets[0].data;

                            const total =
                                data.reduce((a, b) => a + b,0);

                            const percentage =
                                ((value / total) * 100).toFixed(1);

                            return percentage + "%";
                        }
                   }
                }
            }
        }
    );
}

// ======================
// Render UI
// ======================


function renderUI() {

    const balance = calculateBalance();

    salaryDisplay.textContent =
`${currencySymbols[currentCurrency]}${convertAmount(salary).toFixed(2)}`;
    document.getElementById(
    "expensesDisplay"
).textContent =
`${currencySymbols[currentCurrency]}${convertAmount(getTotalExpenses()).toFixed(2)}`;

   balanceDisplay.textContent =
`${currencySymbols[currentCurrency]}${convertAmount(balance).toFixed(2)}`;
    renderExpenses();

    renderChart();

    checkThreshold(balance);

    // =====================
    // Budget Progress Bar
    // =====================

        const percent =
            salary > 0
                ? (getTotalExpenses() / salary) * 100
                : 0;

        const progressBar =
            document.getElementById("progress");

        progressBar.style.width =
            Math.min(percent, 100) + "%";

        document.getElementById(
            "progressText"
        ).textContent =
            percent.toFixed(1) +
            "% of salary spent";

        // Change color based on usage
        if (percent < 50) {
            progressBar.style.background =
                "#10b981"; // Green
        }
        else if (percent < 80) {
            progressBar.style.background =
                "#f59e0b"; // Yellow
        }
        else {
            progressBar.style.background =
                "#ef4444"; // Red
        }
    }

// ======================
// Form Submission
// ======================

financeForm.addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const salaryValue =
            salaryInput.value;

        const expenseName =
            expenseNameInput.value;

        const expenseAmount =
            expenseAmountInput.value;

        if (
            !validateInputs(
                salaryValue,
                expenseName,
                expenseAmount
            )
        ) {
            return;
        }

        salary = Number(salaryValue);

        addExpense(
            expenseName,
            Number(expenseAmount)
        );

        const currentSalary = salary;

        financeForm.reset();

        salaryInput.value = currentSalary;
    }
);


// ======================
// Currency Conversion
// ======================

currencySelect.addEventListener(
    "change",
    function () {

        currentCurrency = this.value;

        renderUI();
    }
);

// ======================
// PDF Download
// ======================


downloadPdfBtn.addEventListener("click", () => {
    const symbol =
    currentCurrency === "INR"
        ? "INR "
        : currencySymbols[currentCurrency];

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF("landscape");

    const date = new Date().toLocaleString();

    // ======================
    // PAGE 1
    // ======================

    // Header
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 0, 297, 30, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text(
        "Personal Finance Report",
        15,
        18
    );

    doc.setFontSize(10);
    doc.text(
        `Generated on: ${date}`,
        220,
        15
    );

    doc.setTextColor(0, 0, 0);

    // Summary Cards
    const cards = [
    {
        title: "Total Salary",
        value: `${symbol}${convertAmount(salary).toFixed(2)}`
    },
    {
        title: "Expenses",
        value: `${symbol}${convertAmount(getTotalExpenses()).toFixed(2)}`
    },
    {
        title: "Balance",
        value: `${symbol}${convertAmount(calculateBalance()).toFixed(2)}`
    }
];
    let x = 15;

    cards.forEach(card => {

        doc.setFillColor(240, 247, 255);

        doc.roundedRect(
            x,
            45,
            45,
            35,
            5,
            5,
            "F"
        );

        doc.setFontSize(11);
        doc.text(
            card.title,
            x + 10,
            60
        );

        doc.setFontSize(13);
        doc.text(
            card.value,
            x + 10,
            72
        );

        x += 55;
    });

    // Expense Table Title

    doc.setFontSize(18);
    doc.text(
        "Expense Details",
        15,
        110
    );

    // Table Header

    doc.setFillColor(230, 350, 800);

    doc.rect(
        15,
        120,
        240,
        12,
        "F"
    );

    doc.text(
    "Expense",
    20,
    128
);

doc.text(
    "Amount",
    120,
    128,
    { align: "right" }
);
doc.text(
    "Expense",
    145,
    128
);

doc.text(
    "Amount",
    245,
    128,
    { align: "right" }
);

    // Table Rows

    let leftX = 15;
let rightX = 140;

let y = 145;

const rowHeight = 15;

expenses.forEach((expense, index) => {

    const row = Math.floor(index / 2);

    const x = index % 2 === 0
        ? leftX
        : rightX;

    const currentY = y + (row * rowHeight);

    doc.rect(
        x,
        currentY - 8,
        110,
        12
    );

    doc.text(
        expense.name,
        x + 5,
        currentY
    );

    doc.text(
        `${symbol}${convertAmount(expense.amount).toFixed(2)}`,
        x + 105,
        currentY,
        { align: "right" }
    );
});

    // Footer

    doc.setFontSize(10);

    doc.text(
        "Generated by Personal Finance Tracker",
        120,
        200
    );

    // ======================
    // PAGE 2
    // ======================

    doc.addPage();

    const chart1 =
        document.getElementById(
            "salaryExpenseChart"
        );

    const chart1Img =
        chart1.toDataURL("image/png");

    doc.setFontSize(22);

    doc.text(
        "Expense vs Remaining Balance",
        100,
        25
    );

    doc.addImage(
        chart1Img,
        "PNG",
        70,
        40,
        150,
        100
    );

    // Footer

    doc.setFontSize(10);

    doc.text(
        "Generated by Personal Finance Tracker",
        120,
        200
    );


    // ======================
    // PAGE 3
    // ======================

    doc.addPage();

    const chart2 =
        document.getElementById(
            "expenseBreakdownChart"
        );

    const chart2Img =
        chart2.toDataURL("image/png");

    doc.setFontSize(22);

    doc.text(
        "Expense Breakdown",
        100,
        25
    );

    doc.addImage(
        chart2Img,
        "PNG",
        70,
        40,
        150,
        100
    );

    // Footer

    doc.setFontSize(10);

    doc.text(
        "Generated by Personal Finance Tracker",
        120,
        200
    );

    // Save PDF

    doc.save(
        "Personal_Finance_Report.pdf"
    );
});


// ======================
// Initialize App
// ======================

loadData();

const themeBtn =
    document.getElementById("themeBtn");

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle(
        "dark-theme"
    );

    const dark =
        document.body.classList.contains(
            "dark-theme"
        );

    localStorage.setItem(
        "theme",
        dark ? "dark" : "light"
    );

    themeBtn.innerHTML = dark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    renderChart();    
});

if (
    localStorage.getItem("theme") ===
    "dark"
) {
    document.body.classList.add(
        "dark-theme"
    );

    themeBtn.innerHTML =
        "☀️ Light Mode";
}

renderChart();