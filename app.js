const STORAGE_KEY = "grace-flujo-mvp-v1";

export const seedState = {
  startingCash: 15000,
  weeks: [
    {
      label: "Semana 1",
      weekStart: "2026-06-22",
      commitments: 27037,
      advanceReserve: 0
    },
    {
      label: "Semana 2",
      weekStart: "2026-06-29",
      commitments: 18000,
      advanceReserve: 4500
    },
    {
      label: "Semana 3",
      weekStart: "2026-07-06",
      commitments: 26000,
      advanceReserve: 7000
    },
    {
      label: "Semana 4",
      weekStart: "2026-07-13",
      commitments: 22000,
      advanceReserve: 5000
    }
  ],
  incomeEntries: [
    {
      id: "seed-income-1-confirmed",
      weekIndex: 0,
      date: "2026-06-22",
      payerName: "Paciente demo",
      concept: "Terapias confirmadas",
      amount: 6885,
      status: "confirmed"
    },
    {
      id: "seed-income-2-confirmed",
      weekIndex: 1,
      date: "2026-06-29",
      payerName: "Cliente confirmado",
      concept: "Cobranza programada",
      amount: 12000,
      status: "confirmed"
    },
    {
      id: "seed-income-2-expected",
      weekIndex: 1,
      date: "2026-07-01",
      payerName: "Citas por confirmar",
      concept: "Ingresos esperados",
      amount: 16000,
      status: "expected"
    },
    {
      id: "seed-income-3-confirmed",
      weekIndex: 2,
      date: "2026-07-06",
      payerName: "Cliente confirmado",
      concept: "Cobranza programada",
      amount: 30000,
      status: "confirmed"
    },
    {
      id: "seed-income-3-expected",
      weekIndex: 2,
      date: "2026-07-08",
      payerName: "Citas por confirmar",
      concept: "Ingresos esperados",
      amount: 12000,
      status: "expected"
    },
    {
      id: "seed-income-4-confirmed",
      weekIndex: 3,
      date: "2026-07-13",
      payerName: "Cliente confirmado",
      concept: "Cobranza programada",
      amount: 16000,
      status: "confirmed"
    },
    {
      id: "seed-income-4-expected",
      weekIndex: 3,
      date: "2026-07-15",
      payerName: "Citas por confirmar",
      concept: "Ingresos esperados",
      amount: 20000,
      status: "expected"
    }
  ],
  expenseEntries: [
    {
      id: "seed-expense-1-fixed",
      weekIndex: 0,
      date: "2026-06-22",
      concept: "Renta y servicios",
      category: "Operacion",
      amount: 8500,
      type: "fixed"
    },
    {
      id: "seed-expense-2-variable",
      weekIndex: 1,
      date: "2026-07-01",
      concept: "Comisiones",
      category: "Ventas",
      amount: 3200,
      type: "variable"
    }
  ]
};

const currency = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0
});

const amountFieldLabels = {
  commitments: "Compromisos",
  advanceReserve: "Reserva anticipos"
};

const incomeStatusLabels = {
  expected: "Esperado",
  confirmed: "Confirmado",
  cancelled: "Cancelado"
};

const incomeStatusOptions = Object.keys(incomeStatusLabels);

const expenseTypeLabels = {
  fixed: "Fijo",
  variable: "Variable"
};

const expenseTypeOptions = Object.keys(expenseTypeLabels);

export function toAmount(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function formatCurrency(value) {
  return currency.format(Math.round(value));
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

function normalizeWeek(week, index) {
  return {
    label: week?.label || `Semana ${index + 1}`,
    weekStart: week?.weekStart || addDays("2026-06-22", index * 7),
    commitments: toAmount(week?.commitments),
    advanceReserve: toAmount(week?.advanceReserve)
  };
}

function normalizeIncomeEntry(entry, index, weekCount) {
  const weekIndex = Number(entry?.weekIndex);
  const status = incomeStatusOptions.includes(entry?.status) ? entry.status : "expected";

  return {
    id: entry?.id || `income-${Date.now()}-${index}`,
    weekIndex: Number.isInteger(weekIndex) && weekIndex >= 0 && weekIndex < weekCount ? weekIndex : 0,
    date: entry?.date || "",
    payerName: entry?.payerName || "",
    concept: entry?.concept || "",
    amount: toAmount(entry?.amount),
    status
  };
}

function normalizeExpenseEntry(entry, index, weekCount) {
  const weekIndex = Number(entry?.weekIndex);
  const type = expenseTypeOptions.includes(entry?.type) ? entry.type : "fixed";

  return {
    id: entry?.id || `expense-${Date.now()}-${index}`,
    weekIndex: Number.isInteger(weekIndex) && weekIndex >= 0 && weekIndex < weekCount ? weekIndex : 0,
    date: entry?.date || "",
    concept: entry?.concept || "",
    category: entry?.category || "",
    amount: toAmount(entry?.amount),
    type
  };
}

function createLegacyIncomeEntries(state, weeks) {
  return weeks.flatMap((week, index) => {
    const legacyWeek = state.weeks?.[index] || {};
    const expectedIncome = toAmount(legacyWeek.expectedIncome);
    const confirmedIncome = Math.min(toAmount(legacyWeek.confirmedIncome), expectedIncome);
    const pendingIncome = Math.max(0, expectedIncome - confirmedIncome);
    const entries = [];

    if (confirmedIncome > 0) {
      entries.push({
        id: `legacy-${index + 1}-confirmed`,
        weekIndex: index,
        date: "",
        payerName: "Migracion local",
        concept: `${week.label} cobranza confirmada`,
        amount: confirmedIncome,
        status: "confirmed"
      });
    }

    if (pendingIncome > 0) {
      entries.push({
        id: `legacy-${index + 1}-expected`,
        weekIndex: index,
        date: "",
        payerName: "Migracion local",
        concept: `${week.label} ingresos esperados`,
        amount: pendingIncome,
        status: "expected"
      });
    }

    return entries;
  });
}

export function normalizeState(state) {
  const source = state && typeof state === "object" ? state : seedState;
  const sourceWeeks = Array.isArray(source.weeks) && source.weeks.length > 0
    ? source.weeks
    : seedState.weeks;
  const weeks = sourceWeeks.map(normalizeWeek);
  const sourceEntries = Array.isArray(source.incomeEntries)
    ? source.incomeEntries
    : createLegacyIncomeEntries(source, weeks);

  return {
    startingCash: toAmount(source.startingCash),
    weeks,
    incomeEntries: sourceEntries.map((entry, index) => normalizeIncomeEntry(entry, index, weeks.length)),
    expenseEntries: Array.isArray(source.expenseEntries)
      ? source.expenseEntries.map((entry, index) => normalizeExpenseEntry(entry, index, weeks.length))
      : []
  };
}

export function summarizeIncomeEntries(state) {
  const normalized = normalizeState(state);
  const totals = normalized.weeks.map(() => ({
    expectedIncome: 0,
    confirmedIncome: 0
  }));

  normalized.incomeEntries.forEach((entry) => {
    const weekTotals = totals[entry.weekIndex];
    if (!weekTotals || entry.status === "cancelled") return;
    weekTotals.expectedIncome += entry.amount;
    if (entry.status === "confirmed") {
      weekTotals.confirmedIncome += entry.amount;
    }
  });

  return totals;
}

export function summarizeExpenseEntries(state) {
  const normalized = normalizeState(state);
  const totals = normalized.weeks.map(() => ({
    fixedExpense: 0,
    variableExpense: 0,
    expense: 0
  }));

  normalized.expenseEntries.forEach((entry) => {
    const weekTotals = totals[entry.weekIndex];
    if (!weekTotals) return;
    if (entry.type === "variable") {
      weekTotals.variableExpense += entry.amount;
    } else {
      weekTotals.fixedExpense += entry.amount;
    }
    weekTotals.expense += entry.amount;
  });

  return totals;
}

export function calculateProjection(state) {
  const normalized = normalizeState(state);
  const incomeTotals = summarizeIncomeEntries(normalized);
  const expenseTotals = summarizeExpenseEntries(normalized);
  let projectedOpening = toAmount(normalized.startingCash);
  let confirmedOpening = toAmount(normalized.startingCash);
  let minConfirmedBalance = confirmedOpening;
  let cashNeeded = 0;

  const rows = normalized.weeks.map((week, index) => {
    const expectedIncome = incomeTotals[index]?.expectedIncome ?? 0;
    const confirmedIncome = incomeTotals[index]?.confirmedIncome ?? 0;
    const fixedExpense = expenseTotals[index]?.fixedExpense ?? 0;
    const variableExpense = expenseTotals[index]?.variableExpense ?? 0;
    const expense = expenseTotals[index]?.expense ?? 0;
    const commitments = toAmount(week.commitments);
    const advanceReserve = toAmount(week.advanceReserve);
    const outflow = commitments + expense + advanceReserve;
    const breakEven = outflow;
    const breakEvenGap = Math.max(0, breakEven - confirmedIncome);
    const operatingBalance = confirmedIncome - breakEven;
    const projectedClosing = projectedOpening + expectedIncome - outflow;
    const confirmedClosing = confirmedOpening + confirmedIncome - outflow;
    minConfirmedBalance = Math.min(minConfirmedBalance, confirmedClosing);
    cashNeeded = Math.max(cashNeeded, Math.abs(Math.min(0, confirmedClosing)));

    const status = confirmedClosing < 0
      ? "risk"
      : projectedClosing < 0 || confirmedIncome < expectedIncome * 0.6
        ? "warn"
        : "ok";

    const row = {
      ...week,
      index,
      expectedIncome,
      confirmedIncome,
      fixedExpense,
      variableExpense,
      expense,
      commitments,
      advanceReserve,
      breakEven,
      breakEvenGap,
      operatingBalance,
      projectedOpening,
      confirmedOpening,
      projectedClosing,
      confirmedClosing,
      status
    };

    projectedOpening = projectedClosing;
    confirmedOpening = confirmedClosing;
    return row;
  });

  return {
    rows,
    finalProjectedBalance: rows.at(-1)?.projectedClosing ?? toAmount(state.startingCash),
    totalConfirmedIncome: rows.reduce((sum, week) => sum + week.confirmedIncome, 0),
    totalExpectedIncome: rows.reduce((sum, week) => sum + week.expectedIncome, 0),
    totalExpense: rows.reduce((sum, week) => sum + week.expense, 0),
    totalOutflow: rows.reduce((sum, week) => sum + week.breakEven, 0),
    cashNeeded,
    minConfirmedBalance,
    firstRisk: rows.find((week) => week.status === "risk")
  };
}

export function buildReport(state, mode = "weekly") {
  const projection = calculateProjection(state);
  const points = new Map();

  projection.rows.forEach((week) => {
    const period = mode === "monthly" ? week.weekStart.slice(0, 7) : week.label;
    const current = points.get(period) || {
      period,
      confirmedIncome: 0,
      expense: 0,
      breakEven: 0,
      operatingBalance: 0,
      breakEvenGap: 0
    };

    current.confirmedIncome += week.confirmedIncome;
    current.expense += week.expense;
    current.breakEven += week.breakEven;
    current.operatingBalance += week.operatingBalance;
    current.breakEvenGap += week.breakEvenGap;
    points.set(period, current);
  });

  return [...points.values()];
}

function readState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return normalizeState(stored ? JSON.parse(stored) : seedState);
  } catch {
    return normalizeState(seedState);
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderStatus(status) {
  const labels = {
    ok: "OK",
    warn: "Atencion",
    risk: "Riesgo"
  };
  return `<span class="status ${status}">${labels[status]}</span>`;
}

function renderIncomeStatus(status) {
  return `<span class="status income-status ${status}">${incomeStatusLabels[status]}</span>`;
}

function renderExpenseType(type) {
  return `<span class="status expense-type ${type}">${expenseTypeLabels[type]}</span>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderAmountInput(field, index, weekLabel, value) {
  const id = `${field}-${index}`;
  const label = `${amountFieldLabels[field]} ${weekLabel}`;
  return `
    <label class="visually-hidden" for="${id}">${escapeHtml(label)}</label>
    <input
      id="${id}"
      type="number"
      name="${id}"
      inputmode="decimal"
      enterkeyhint="done"
      min="0"
      step="1"
      value="${value}"
      data-index="${index}"
      data-field="${field}"
    >
  `;
}

function renderTextInput(field, entry, label, value, type = "text") {
  const id = `${field}-${entry.id}`;
  return `
    <label class="visually-hidden" for="${id}">${escapeHtml(label)}</label>
    <input
      id="${id}"
      type="${type}"
      name="${id}"
      value="${escapeHtml(value)}"
      ${type === "number" ? 'inputmode="decimal" min="0" step="1"' : ""}
      data-entry-id="${escapeHtml(entry.id)}"
      data-entry-field="${field}"
    >
  `;
}

function renderWeekSelect(entry, weeks) {
  const id = `week-${entry.id}`;
  return `
    <label class="visually-hidden" for="${id}">Semana del registro</label>
    <select id="${id}" data-entry-id="${escapeHtml(entry.id)}" data-entry-field="weekIndex">
      ${weeks.map((week, index) => `
        <option value="${index}" ${entry.weekIndex === index ? "selected" : ""}>${escapeHtml(week.label)}</option>
      `).join("")}
    </select>
  `;
}

function renderStatusSelect(entry) {
  const id = `income-status-${entry.id}`;
  return `
    <label class="visually-hidden" for="${id}">Estado del ingreso</label>
    <select id="${id}" data-entry-id="${escapeHtml(entry.id)}" data-entry-field="status">
      ${incomeStatusOptions.map((status) => `
        <option value="${status}" ${entry.status === status ? "selected" : ""}>${incomeStatusLabels[status]}</option>
      `).join("")}
    </select>
  `;
}

function renderExpenseTypeSelect(entry) {
  const id = `expense-type-${entry.id}`;
  return `
    <label class="visually-hidden" for="${id}">Tipo de gasto</label>
    <select id="${id}" data-expense-id="${escapeHtml(entry.id)}" data-expense-field="type">
      ${expenseTypeOptions.map((type) => `
        <option value="${type}" ${entry.type === type ? "selected" : ""}>${expenseTypeLabels[type]}</option>
      `).join("")}
    </select>
  `;
}

function renderExpenseWeekSelect(entry, weeks) {
  const id = `expense-week-${entry.id}`;
  return `
    <label class="visually-hidden" for="${id}">Semana del gasto</label>
    <select id="${id}" data-expense-id="${escapeHtml(entry.id)}" data-expense-field="weekIndex">
      ${weeks.map((week, index) => `
        <option value="${index}" ${entry.weekIndex === index ? "selected" : ""}>${escapeHtml(week.label)}</option>
      `).join("")}
    </select>
  `;
}

function renderExpenseInput(field, entry, label, value, type = "text") {
  const id = `${field}-${entry.id}`;
  return `
    <label class="visually-hidden" for="${id}">${escapeHtml(label)}</label>
    <input
      id="${id}"
      type="${type}"
      name="${id}"
      value="${escapeHtml(value)}"
      ${type === "number" ? 'inputmode="decimal" min="0" step="1"' : ""}
      data-expense-id="${escapeHtml(entry.id)}"
      data-expense-field="${field}"
    >
  `;
}

function renderBalanceRows(state, mode) {
  return buildReport(state, mode).map((point) => `
    <tr>
      <th scope="row">${escapeHtml(point.period)}</th>
      <td class="money">${formatCurrency(point.confirmedIncome)}</td>
      <td class="money">${formatCurrency(point.expense)}</td>
      <td class="money">${formatCurrency(point.breakEven)}</td>
      <td class="money ${point.operatingBalance < 0 ? "negative" : "positive"}">${formatCurrency(point.operatingBalance)}</td>
      <td class="money">${formatCurrency(point.breakEvenGap)}</td>
    </tr>
  `).join("");
}

function renderInsights(projection) {
  const liquidityMessage = projection.firstRisk
    ? `${projection.firstRisk.label} queda debajo de cero con cobranza confirmada.`
    : "El flujo confirmado cubre los compromisos registrados.";
  const reserveTotal = projection.rows.reduce((sum, week) => sum + week.advanceReserve, 0);
  const gap = Math.max(0, projection.totalExpectedIncome - projection.totalConfirmedIncome);

  return [
    liquidityMessage,
    `Cobranza pendiente por confirmar: ${formatCurrency(gap)}.`,
    `Reserva total de anticipos: ${formatCurrency(reserveTotal)}.`,
    `Gastos registrados: ${formatCurrency(projection.totalExpense)}.`,
    `Punto de equilibrio del periodo: ${formatCurrency(projection.totalOutflow)}.`
  ];
}

function updateDerived(state) {
  const projection = calculateProjection(state);
  const insightList = document.querySelector("#insightList");
  const liveStatus = document.querySelector("#flowLiveStatus");
  const incomeSummary = document.querySelector("#incomeSummary");
  const expenseSummary = document.querySelector("#expenseSummary");
  const balanceRows = document.querySelector("#balanceRows");
  const reportMode = document.querySelector("[name='reportMode']:checked")?.value || "weekly";

  document.body.dataset.flowStatus = projection.firstRisk ? "risk" : "ok";

  document.querySelector("#finalBalance").textContent = formatCurrency(projection.finalProjectedBalance);
  document.querySelector("#confirmedIncome").textContent = formatCurrency(projection.totalConfirmedIncome);
  document.querySelector("#totalExpenses").textContent = formatCurrency(projection.totalExpense);
  document.querySelector("#cashNeeded").textContent = formatCurrency(projection.cashNeeded);
  document.querySelector("#riskWeek").textContent = projection.firstRisk?.label ?? "Sin riesgo";
  document.querySelector("#riskWeekHint").textContent = projection.firstRisk
    ? `Faltante estimado: ${formatCurrency(Math.abs(projection.firstRisk.confirmedClosing))}.`
    : "Todas las semanas tienen saldo confirmado positivo.";
  document.querySelector("#finalBalanceHint").textContent = projection.finalProjectedBalance < 0
    ? "Hace falta ajustar cobranza o compromisos."
    : "Calculado con ingresos esperados.";

  projection.rows.forEach((week, index) => {
    const expectedCell = document.querySelector(`[data-expected="${index}"]`);
    const confirmedCell = document.querySelector(`[data-confirmed="${index}"]`);
    const projectedCell = document.querySelector(`[data-projected="${index}"]`);
    const expenseCell = document.querySelector(`[data-expense="${index}"]`);
    const statusCell = document.querySelector(`[data-status="${index}"]`);
    const row = document.querySelector(`[data-row="${index}"]`);
    if (expectedCell) expectedCell.textContent = formatCurrency(week.expectedIncome);
    if (confirmedCell) confirmedCell.textContent = formatCurrency(week.confirmedIncome);
    if (projectedCell) projectedCell.textContent = formatCurrency(week.projectedClosing);
    if (expenseCell) expenseCell.textContent = formatCurrency(week.expense);
    if (statusCell) statusCell.innerHTML = renderStatus(week.status);
    if (row) row.dataset.rowStatus = week.status;
  });

  insightList.innerHTML = renderInsights(projection)
    .map((item) => `<li>${item}</li>`)
    .join("");

  if (liveStatus) {
    liveStatus.textContent = projection.firstRisk
      ? `Riesgo detectado en ${projection.firstRisk.label}.`
      : "Flujo sin semanas en riesgo.";
  }

  if (incomeSummary) {
    const activeEntries = state.incomeEntries.filter((entry) => entry.status !== "cancelled").length;
    const cancelledEntries = state.incomeEntries.length - activeEntries;
    incomeSummary.textContent = `${activeEntries} ingresos activos, ${cancelledEntries} cancelados.`;
  }

  if (expenseSummary) {
    expenseSummary.textContent = `${state.expenseEntries.length} gastos registrados.`;
  }

  if (balanceRows) {
    balanceRows.innerHTML = renderBalanceRows(state, reportMode);
  }
}

function render(state) {
  const normalized = normalizeState(state);
  const projection = calculateProjection(state);
  const rows = document.querySelector("#projectionRows");
  const incomeRows = document.querySelector("#incomeRows");
  const expenseRows = document.querySelector("#expenseRows");

  document.querySelector("#startingCash").value = normalized.startingCash;
  rows.innerHTML = projection.rows.map((week, index) => {
    const weekLabel = escapeHtml(week.label);
    return `
    <tr data-row="${index}" data-row-status="${week.status}">
      <th class="week-label" scope="row">${weekLabel}</th>
      <td class="money" data-expected="${index}"></td>
      <td class="money" data-confirmed="${index}"></td>
      <td class="money" data-expense="${index}"></td>
      <td>${renderAmountInput("commitments", index, week.label, week.commitments)}</td>
      <td>${renderAmountInput("advanceReserve", index, week.label, week.advanceReserve)}</td>
      <td class="money" data-projected="${index}"></td>
      <td data-status="${index}"></td>
    </tr>
  `;
  }).join("");

  incomeRows.innerHTML = normalized.incomeEntries.map((entry) => `
    <tr data-income-row="${escapeHtml(entry.id)}" data-income-status="${entry.status}">
      <td>${renderWeekSelect(entry, normalized.weeks)}</td>
      <td>${renderTextInput("date", entry, "Fecha del ingreso", entry.date, "date")}</td>
      <td>${renderTextInput("payerName", entry, "Cliente o paciente", entry.payerName)}</td>
      <td>${renderTextInput("concept", entry, "Concepto del ingreso", entry.concept)}</td>
      <td>${renderTextInput("amount", entry, "Monto del ingreso", entry.amount, "number")}</td>
      <td>${renderStatusSelect(entry)}</td>
      <td>${renderIncomeStatus(entry.status)}</td>
    </tr>
  `).join("");

  expenseRows.innerHTML = normalized.expenseEntries.length > 0
    ? normalized.expenseEntries.map((entry) => `
      <tr data-expense-row="${escapeHtml(entry.id)}">
        <td>${renderExpenseWeekSelect(entry, normalized.weeks)}</td>
        <td>${renderExpenseInput("date", entry, "Fecha del gasto", entry.date, "date")}</td>
        <td>${renderExpenseInput("concept", entry, "Concepto del gasto", entry.concept)}</td>
        <td>${renderExpenseInput("category", entry, "Categoria del gasto", entry.category)}</td>
        <td>${renderExpenseInput("amount", entry, "Monto del gasto", entry.amount, "number")}</td>
        <td>${renderExpenseTypeSelect(entry)}</td>
        <td>${renderExpenseType(entry.type)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="7" class="empty-state">Sin gastos registrados todavia.</td></tr>`;

  updateDerived(state);
}

export function toCsv(state) {
  const projection = calculateProjection(state);
  const header = [
    "Semana",
    "Ingresos esperados",
    "Cobranza confirmada",
    "Gastos",
    "Compromisos",
    "Reserva anticipos",
    "Punto de equilibrio",
    "Balance operativo",
    "Ingresos individuales activos",
    "Ingresos cancelados",
    "Saldo proyectado",
    "Saldo confirmado",
    "Estado"
  ];
  const normalized = normalizeState(state);
  const rows = projection.rows.map((week, index) => {
    const entries = normalized.incomeEntries.filter((entry) => entry.weekIndex === index);
    const activeEntries = entries.filter((entry) => entry.status !== "cancelled").length;
    const cancelledEntries = entries.length - activeEntries;
    return [
    week.label,
    week.expectedIncome,
    week.confirmedIncome,
    week.expense,
    week.commitments,
    week.advanceReserve,
    week.breakEven,
    week.operatingBalance,
    activeEntries,
    cancelledEntries,
    Math.round(week.projectedClosing),
    Math.round(week.confirmedClosing),
    week.status
    ];
  });
  return [header, ...rows].map((row) => row.join(",")).join("\n");
}

function createIncomeEntry(weekIndex = 0) {
  return {
    id: `income-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    weekIndex,
    date: "",
    payerName: "",
    concept: "",
    amount: 0,
    status: "expected"
  };
}

function createExpenseEntry(weekIndex = 0) {
  return {
    id: `expense-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    weekIndex,
    date: "",
    concept: "",
    category: "",
    amount: 0,
    type: "fixed"
  };
}

function updateIncomeEntry(state, entryId, field, value) {
  const entry = state.incomeEntries.find((item) => item.id === entryId);
  if (!entry) return;

  if (field === "weekIndex") {
    const weekIndex = Number(value);
    entry.weekIndex = Number.isInteger(weekIndex) ? Math.max(0, Math.min(state.weeks.length - 1, weekIndex)) : 0;
    return;
  }

  if (field === "amount") {
    entry.amount = toAmount(value);
    return;
  }

  if (field === "status") {
    entry.status = incomeStatusOptions.includes(value) ? value : "expected";
    return;
  }

  if (["date", "payerName", "concept"].includes(field)) {
    entry[field] = value;
  }
}

function updateExpenseEntry(state, entryId, field, value) {
  const entry = state.expenseEntries.find((item) => item.id === entryId);
  if (!entry) return;

  if (field === "weekIndex") {
    const weekIndex = Number(value);
    entry.weekIndex = Number.isInteger(weekIndex) ? Math.max(0, Math.min(state.weeks.length - 1, weekIndex)) : 0;
    return;
  }

  if (field === "amount") {
    entry.amount = toAmount(value);
    return;
  }

  if (field === "type") {
    entry.type = expenseTypeOptions.includes(value) ? value : "fixed";
    return;
  }

  if (["date", "concept", "category"].includes(field)) {
    entry[field] = value;
  }
}

function addDays(date, days) {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function downloadCsv(state) {
  const blob = new Blob([toCsv(state)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "proyeccion-flujo-grace.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function boot() {
  const state = readState();
  saveState(state);
  render(state);

  document.querySelector("#flowForm").addEventListener("submit", (event) => {
    event.preventDefault();
  });

  document.querySelector("#startingCash").addEventListener("input", (event) => {
    state.startingCash = toAmount(event.target.value);
    saveState(state);
    updateDerived(state);
  });

  document.querySelector("#projectionRows").addEventListener("input", (event) => {
    const input = event.target;
    const index = Number(input.dataset.index);
    const field = input.dataset.field;
    if (!Number.isInteger(index) || !field) return;
    state.weeks[index][field] = toAmount(input.value);
    saveState(state);
    updateDerived(state);
  });

  document.querySelector("#addWeekButton").addEventListener("click", () => {
    state.weeks.push({
      label: `Semana ${state.weeks.length + 1}`,
      weekStart: addDays(state.weeks.at(-1)?.weekStart || "2026-06-22", 7),
      commitments: 0,
      advanceReserve: 0
    });
    saveState(state);
    render(state);
  });

  document.querySelector("#resetButton").addEventListener("click", () => {
    const fresh = normalizeState(seedState);
    state.startingCash = fresh.startingCash;
    state.weeks = fresh.weeks;
    state.incomeEntries = fresh.incomeEntries;
    state.expenseEntries = fresh.expenseEntries;
    saveState(state);
    render(state);
  });

  document.querySelector("#exportButton").addEventListener("click", () => {
    downloadCsv(state);
  });

  document.querySelector("#addIncomeButton").addEventListener("click", () => {
    state.incomeEntries.unshift(createIncomeEntry(0));
    saveState(state);
    render(state);
  });

  document.querySelector("#addExpenseButton").addEventListener("click", () => {
    state.expenseEntries.unshift(createExpenseEntry(0));
    saveState(state);
    render(state);
  });

  document.querySelector("#incomeRows").addEventListener("input", (event) => {
    const input = event.target;
    const entryId = input.dataset.entryId;
    const field = input.dataset.entryField;
    if (!entryId || !field) return;
    updateIncomeEntry(state, entryId, field, input.value);
    saveState(state);
    updateDerived(state);
  });

  document.querySelector("#incomeRows").addEventListener("change", (event) => {
    const input = event.target;
    const entryId = input.dataset.entryId;
    const field = input.dataset.entryField;
    if (!entryId || !field) return;
    updateIncomeEntry(state, entryId, field, input.value);
    saveState(state);
    render(state);
  });

  document.querySelector("#expenseRows").addEventListener("input", (event) => {
    const input = event.target;
    const entryId = input.dataset.expenseId;
    const field = input.dataset.expenseField;
    if (!entryId || !field) return;
    updateExpenseEntry(state, entryId, field, input.value);
    saveState(state);
    updateDerived(state);
  });

  document.querySelector("#expenseRows").addEventListener("change", (event) => {
    const input = event.target;
    const entryId = input.dataset.expenseId;
    const field = input.dataset.expenseField;
    if (!entryId || !field) return;
    updateExpenseEntry(state, entryId, field, input.value);
    saveState(state);
    render(state);
  });

  document.querySelector("#reportMode").addEventListener("change", () => {
    updateDerived(state);
  });
}

if (typeof document !== "undefined") {
  boot();
}
