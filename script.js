
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. PAGE NAVIGATION
    // ==========================================

    const views = document.querySelectorAll(".app-view");
    const navigationLinks = document.querySelectorAll(".nav-link");
    const serviceCards = document.querySelectorAll(".service-card");

    function showView(viewId) {
        const selectedView = document.getElementById(viewId);

        if (!selectedView || !selectedView.classList.contains("app-view")) {
            return;
        }

        views.forEach(view => view.classList.remove("active"));
        selectedView.classList.add("active");

        navigationLinks.forEach(link => {
            link.classList.toggle("active", link.dataset.view === viewId);
        });

        history.replaceState(null, "", `#${viewId}`);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    navigationLinks.forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            showView(link.dataset.view);
        });
    });

    serviceCards.forEach(card => {
        card.addEventListener("click", () => {
            showView(card.dataset.view);
        });
    });

    const initialView = window.location.hash.substring(1);

    if (
        initialView &&
        document.getElementById(initialView)?.classList.contains("app-view")
    ) {
        showView(initialView);
    } else {
        showView("dashboard");
    }


    // ==========================================
    // 2. SHARED DATA
    // ==========================================

    let latestGeometry = null;
    let latestMaterials = null;
    let generatedReportText = "";


    // ==========================================
    // 3. COMMON HELPER FUNCTIONS
    // ==========================================

    function getNumber(id) {
        const element = document.getElementById(id);

        if (!element) {
            throw new Error(`Input field "${id}" was not found.`);
        }

        const rawValue = element.value.trim();
        const value = Number(rawValue);

        if (rawValue === "" || !Number.isFinite(value)) {
            throw new Error("Please enter valid values in all fields.");
        }

        return value;
    }

    function displayNumber(value, decimals = 2) {
        const number = Number(value);

        if (!Number.isFinite(number)) {
            return "--";
        }

        return number.toFixed(decimals);
    }

    function formatRupees(amount) {
        return Number(amount).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    async function sendRequest(url, data) {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok || result.success === false) {
            throw new Error(
                result.error || result.message || "Calculation failed."
            );
        }

        return result;
    }


    // ==========================================
    // 4. BUILDING GEOMETRY CALCULATOR
    // ==========================================

    const geometryButton = document.getElementById("calculate-btn");
    const geometryError = document.getElementById("error-message");

    if (geometryButton) {
        geometryButton.addEventListener("click", async () => {

            geometryError.textContent = "";

            const originalText = geometryButton.textContent;
            geometryButton.disabled = true;
            geometryButton.textContent = "Calculating...";

            try {
                const data = {
                    length: getNumber("length"),
                    width: getNumber("width"),
                    height: getNumber("height"),

                    door_count: getNumber("door_count"),
                    door_width: getNumber("door_width"),
                    door_height: getNumber("door_height"),

                    window_count: getNumber("window_count"),
                    window_width: getNumber("window_width"),
                    window_height: getNumber("window_height")
                };

                if (
                    data.length <= 0 ||
                    data.width <= 0 ||
                    data.height <= 0 ||
                    data.door_count < 0 ||
                    data.window_count < 0 ||
                    !Number.isInteger(data.door_count) ||
                    !Number.isInteger(data.window_count) ||
                    data.door_width <= 0 ||
                    data.door_height <= 0 ||
                    data.window_width <= 0 ||
                    data.window_height <= 0
                ) {
                    throw new Error(
                        "Enter positive dimensions and non-negative whole opening counts."
                    );
                }

                const response = await sendRequest("/api/geometry", data);

                const results =
                    response.results || response.geometry || response;

                latestGeometry = results;
                latestMaterials = null;
                generatedReportText = "";

                document.getElementById("floor-area").textContent =
                    displayNumber(results.floor_area);

                document.getElementById("wall-area").textContent =
                    displayNumber(results.wall_area);

                document.getElementById("room-volume").textContent =
                    displayNumber(results.room_volume);

                document.getElementById("opening-area").textContent =
                    displayNumber(results.opening_area);

                document.getElementById("net-wall-area").textContent =
                    displayNumber(results.net_wall_area);

                document.getElementById("material-floor-area").value =
                    results.floor_area;

                document.getElementById("material-wall-area").value =
                    results.net_wall_area;

                geometryError.textContent =
                    "Geometry calculated successfully.";

            } catch (error) {
                latestGeometry = null;
                latestMaterials = null;
                geometryError.textContent = error.message;

            } finally {
                geometryButton.disabled = false;
                geometryButton.textContent = originalText;
            }

        });
    }


    // ==========================================
    // 5. MATERIAL ESTIMATOR
    // ==========================================

    const materialButton =
        document.getElementById("calculate-materials-btn");

    const materialError =
        document.getElementById("material-error");

    const materialResults =
        document.getElementById("material-results");

    if (materialButton) {
        materialButton.addEventListener("click", async () => {

            materialError.textContent = "";

            const originalText = materialButton.textContent;
            materialButton.disabled = true;
            materialButton.textContent = "Calculating...";

            try {
                const data = {
                    floor_area: getNumber("material-floor-area"),
                    net_wall_area: getNumber("material-wall-area"),

                    tile_length_mm: getNumber("tile-length"),
                    tile_width_mm: getNumber("tile-width"),
                    tile_wastage_percent: getNumber("tile-wastage"),

                    plaster_thickness_mm: getNumber("plaster-thickness"),

                    paint_coverage: getNumber("paint-coverage"),
                    paint_coats: getNumber("paint-coats")
                };

                if (
                    data.floor_area <= 0 ||
                    data.net_wall_area <= 0 ||
                    data.tile_length_mm <= 0 ||
                    data.tile_width_mm <= 0 ||
                    data.tile_wastage_percent < 0 ||
                    data.tile_wastage_percent > 100 ||
                    data.plaster_thickness_mm <= 0 ||
                    data.paint_coverage <= 0 ||
                    data.paint_coats < 1 ||
                    !Number.isInteger(data.paint_coats)
                ) {
                    throw new Error(
                        "Please check your material inputs and enter valid values."
                    );
                }

                const response = await sendRequest("/api/materials", data);

                const materials =
                    response.materials || response.results || response;

                const newMaterials = {
                    tiles: Number(materials.tiles_required),
                    cement: Number(materials.cement_bags),
                    sand: Number(materials.sand_volume),
                    paint: Number(materials.paint_litres)
                };

                if (
                    !Object.values(newMaterials).every(Number.isFinite)
                ) {
                    throw new Error(
                        "The server returned incomplete material results."
                    );
                }

                latestMaterials = newMaterials;
                generatedReportText = "";

                document.getElementById("result-tiles").textContent =
                    displayNumber(materials.tiles_required, 0);

                document.getElementById("result-plaster").textContent =
                    displayNumber(materials.plaster_volume, 3);

                document.getElementById("result-cement").textContent =
                    displayNumber(materials.cement_bags, 0);

                document.getElementById("result-sand").textContent =
                    displayNumber(materials.sand_volume, 3);

                document.getElementById("result-paint").textContent =
                    displayNumber(materials.paint_litres, 2);

                document.getElementById("result-paint-area").textContent =
                    displayNumber(materials.paint_area, 2);

                materialResults.hidden = false;

                materialError.textContent =
                    "Material quantities calculated successfully.";

            } catch (error) {
                latestMaterials = null;
                materialError.textContent = error.message;

            } finally {
                materialButton.disabled = false;
                materialButton.textContent = originalText;
            }

        });
    }


    // ==========================================
    // 6. COST ANALYZER
    // ==========================================

    const costButton =
        document.getElementById("calculate-cost-btn");

    const costError =
        document.getElementById("cost-error");

    if (costButton) {
        costButton.addEventListener("click", () => {

            costError.textContent = "";

            if (!latestMaterials) {
                costError.textContent =
                    "Please calculate material quantities first in the Material Estimator.";
                return;
            }

            const originalText = costButton.textContent;
            costButton.disabled = true;
            costButton.textContent = "Calculating...";

            try {
                const rates = {
                    tile: getNumber("rate-tile"),
                    cement: getNumber("rate-cement"),
                    sand: getNumber("rate-sand"),
                    paint: getNumber("rate-paint")
                };

                if (Object.values(rates).some(rate => rate <= 0)) {
                    throw new Error(
                        "All material prices must be greater than zero."
                    );
                }

                const tileCost = latestMaterials.tiles * rates.tile;
                const cementCost = latestMaterials.cement * rates.cement;
                const sandCost = latestMaterials.sand * rates.sand;
                const paintCost = latestMaterials.paint * rates.paint;

                const totalCost =
                    tileCost + cementCost + sandCost + paintCost;

                document.getElementById("cost-tiles").textContent =
                    formatRupees(tileCost);

                document.getElementById("cost-cement").textContent =
                    formatRupees(cementCost);

                document.getElementById("cost-sand").textContent =
                    formatRupees(sandCost);

                document.getElementById("cost-paint").textContent =
                    formatRupees(paintCost);

                document.getElementById("cost-total").textContent =
                    formatRupees(totalCost);

                document.getElementById("cost-empty").hidden = true;
                document.getElementById("cost-results").hidden = false;

                generatedReportText = "";

            } catch (error) {
                costError.textContent = error.message;

            } finally {
                costButton.disabled = false;
                costButton.textContent = originalText;
            }

        });
    }


    // ==========================================
    // 7. PRICE COMPARISON
    // ==========================================

    const comparePricesBtn =
        document.getElementById("compare-prices-btn");

    if (comparePricesBtn) {
        comparePricesBtn.addEventListener("click", () => {

            const error =
                document.getElementById("comparison-error");

            const results =
                document.getElementById("comparison-results");

            error.hidden = true;
            results.hidden = true;

            try {
                if (!latestMaterials) {
                    throw new Error(
                        "Calculate material quantities first in the Material Estimator."
                    );
                }

                const suppliers = [1, 2, 3].map(number =>
                    document.getElementById(`supplier-${number}`).value.trim()
                );

                if (suppliers.some(name => !name)) {
                    throw new Error("Enter all three supplier names.");
                }

                const materials = [
                    {
                        name: "Cement",
                        id: "cement",
                        quantity: latestMaterials.cement,
                        unit: "bags"
                    },
                    {
                        name: "Sand",
                        id: "sand",
                        quantity: latestMaterials.sand,
                        unit: "m³"
                    },
                    {
                        name: "Tiles",
                        id: "tiles",
                        quantity: latestMaterials.tiles,
                        unit: "pieces"
                    },
                    {
                        name: "Paint",
                        id: "paint",
                        quantity: latestMaterials.paint,
                        unit: "litres"
                    }
                ];

                const totals = [0, 0, 0];
                const rows = [];

                materials.forEach(material => {

                    const rates = [1, 2, 3].map(number => {

                        const input = document.getElementById(
                            `price-${material.id}-${number}`
                        );

                        if (!input || input.value.trim() === "") {
                            throw new Error(
                                `Enter all three prices for ${material.name}.`
                            );
                        }

                        return Number(input.value);

                    });

                    if (rates.some(rate => !Number.isFinite(rate) || rate <= 0)) {
                        throw new Error(
                            `Enter valid positive prices for ${material.name}.`
                        );
                    }

                    const costs = rates.map(rate =>
                        rate * material.quantity
                    );

                    costs.forEach((cost, index) => {
                        totals[index] += cost;
                    });

                    const cheapestIndex =
                        costs.indexOf(Math.min(...costs));

                    rows.push({
                        name: material.name,
                        quantity: material.quantity,
                        unit: material.unit,
                        rates,
                        costs,
                        cheapestIndex
                    });

                });

                const lowestTotal = Math.min(...totals);
                const highestTotal = Math.max(...totals);
                const lowestIndex = totals.indexOf(lowestTotal);

                document.getElementById("cheapest-total").textContent =
                    formatRupees(lowestTotal);

                document.getElementById("cheapest-supplier").textContent =
                    suppliers[lowestIndex];

                document.getElementById("potential-savings").textContent =
                    formatRupees(highestTotal - lowestTotal);

                document.getElementById("comparison-summary").textContent =
                    `Lowest overall cost: ${suppliers[lowestIndex]}`;

                let tableHTML = `
                    <div class="table-responsive">
                    <table class="comparison-result-table">
                        <thead>
                            <tr>
                                <th>Material</th>
                                <th>Quantity</th>
                                <th>Lowest Rate</th>
                                <th>Cheapest Supplier</th>
                                <th>Total Cost</th>
                            </tr>
                        </thead>
                        <tbody>
                `;

                rows.forEach(row => {

                    const index = row.cheapestIndex;

                    tableHTML += `
                        <tr>
                            <td>${row.name}</td>
                            <td>${row.quantity} ${row.unit}</td>
                            <td>${formatRupees(row.rates[index])}</td>
                            <td class="cheapest">${escapeHTML(suppliers[index])}</td>
                            <td>${formatRupees(row.costs[index])}</td>
                        </tr>
                    `;

                });

                tableHTML += `
                        </tbody>
                    </table>
                    </div>

                    <h3>Supplier Total Comparison</h3>
                    <ul>
                        ${suppliers.map((name, index) =>
                            `<li>${escapeHTML(name)}: ${formatRupees(totals[index])}</li>`
                        ).join("")}
                    </ul>
                `;

                document.getElementById("comparison-details").innerHTML =
                    tableHTML;

                results.hidden = false;
                generatedReportText = "";

            } catch (err) {
                error.textContent = err.message;
                error.hidden = false;
            }

        });
    }


    // ==========================================
    // 8. BUDGET OPTIMIZATION
    // ==========================================

    const optimizeBudgetBtn =
        document.getElementById("optimize-budget-btn");

    if (optimizeBudgetBtn) {
        optimizeBudgetBtn.addEventListener("click", () => {

            const error = document.getElementById("budget-error");
            const results = document.getElementById("budget-results");

            error.hidden = true;
            results.hidden = true;

            try {
                if (!latestMaterials) {
                    throw new Error(
                        "Calculate material quantities first in Material Estimator."
                    );
                }

                const budget = getNumber("project-budget");

                if (budget <= 0) {
                    throw new Error("Enter a budget greater than zero.");
                }

                const materials = [
                    {
                        name: "Cement",
                        id: "cement",
                        quantity: latestMaterials.cement,
                        unit: "bags"
                    },
                    {
                        name: "Sand",
                        id: "sand",
                        quantity: latestMaterials.sand,
                        unit: "m³"
                    },
                    {
                        name: "Tiles",
                        id: "tiles",
                        quantity: latestMaterials.tiles,
                        unit: "pieces"
                    },
                    {
                        name: "Paint",
                        id: "paint",
                        quantity: latestMaterials.paint,
                        unit: "litres"
                    }
                ];

                let minimumTotal = 0;
                const plan = [];

                materials.forEach(material => {

                    const rates = [1, 2, 3].map(number => {

                        const input = document.getElementById(
                            `price-${material.id}-${number}`
                        );

                        if (!input || input.value.trim() === "") {
                            throw new Error(
                                `Enter all supplier rates for ${material.name} in Price Comparison.`
                            );
                        }

                        return Number(input.value);

                    });

                    if (rates.some(rate => !Number.isFinite(rate) || rate <= 0)) {
                        throw new Error(
                            `Enter valid positive supplier rates for ${material.name}.`
                        );
                    }

                    const lowestRate = Math.min(...rates);
                    const supplierIndex = rates.indexOf(lowestRate);

                    const materialCost =
                        material.quantity * lowestRate;

                    minimumTotal += materialCost;

                    const supplierInput = document.getElementById(
                        `supplier-${supplierIndex + 1}`
                    );

                    if (!supplierInput || !supplierInput.value.trim()) {
                        throw new Error("Enter all supplier names first.");
                    }

                    plan.push({
                        name: material.name,
                        quantity: material.quantity,
                        unit: material.unit,
                        rate: lowestRate,
                        supplier: supplierInput.value.trim(),
                        cost: materialCost
                    });

                });

                const remaining = budget - minimumTotal;

                document.getElementById("budget-minimum-cost").textContent =
                    formatRupees(minimumTotal);

                document.getElementById("budget-available").textContent =
                    formatRupees(budget);

                document.getElementById("budget-remaining").textContent =
                    formatRupees(Math.abs(remaining));

                const status = document.getElementById("budget-status");

                if (remaining >= 0) {

                    status.className = "budget-status within-budget";

                    status.textContent =
                        `Your estimated material cost fits within your budget. Remaining budget: ${formatRupees(remaining)}.`;

                } else {

                    status.className = "budget-status over-budget";

                    status.textContent =
                        `Your budget is insufficient. You need an additional ${formatRupees(Math.abs(remaining))}.`;

                }

                let planHTML = `
                    <div class="table-responsive">
                    <table class="budget-plan-table">
                        <thead>
                            <tr>
                                <th>Material</th>
                                <th>Quantity</th>
                                <th>Supplier</th>
                                <th>Rate</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                `;

                plan.forEach(item => {

                    planHTML += `
                        <tr>
                            <td>${item.name}</td>
                            <td>${item.quantity} ${item.unit}</td>
                            <td>${escapeHTML(item.supplier)}</td>
                            <td>${formatRupees(item.rate)}</td>
                            <td>${formatRupees(item.cost)}</td>
                        </tr>
                    `;

                });

                planHTML += `
                        </tbody>
                    </table>
                    </div>
                    <h3>Minimum Estimated Material Cost: ${formatRupees(minimumTotal)}</h3>
                `;

                document.getElementById("budget-plan").innerHTML =
                    planHTML;

                results.hidden = false;
                generatedReportText = "";

            } catch (err) {
                error.textContent = err.message;
                error.hidden = false;
            }

        });
    }


    // ==========================================
    // 9. PROJECT REPORT GENERATION
    // ==========================================

    const generateReportBtn =
        document.getElementById("generate-report-btn");

    if (generateReportBtn) {
        generateReportBtn.addEventListener("click", () => {

            const error = document.getElementById("report-error");
            const preview = document.getElementById("report-preview");

            error.hidden = true;
            preview.hidden = true;

            try {
                const projectName =
                    document.getElementById("report-project-name").value.trim();

                const location =
                    document.getElementById("report-location").value.trim();

                if (!projectName) {
                    throw new Error("Please enter a project name.");
                }

                if (!latestGeometry || !latestMaterials) {
                    throw new Error(
                        "Calculate geometry and material quantities before generating a report."
                    );
                }

                const geometryFields = [
                    ["Floor Area", "floor-area", "m²"],
                    ["Total Wall Area", "wall-area", "m²"],
                    ["Room Volume", "room-volume", "m³"],
                    ["Opening Area", "opening-area", "m²"],
                    ["Net Wall Area", "net-wall-area", "m²"]
                ];

                const materialFields = [
                    ["Tiles Required", "result-tiles", "pieces"],
                    ["Plaster Volume", "result-plaster", "m³"],
                    ["Cement Required", "result-cement", "bags"],
                    ["Sand Required", "result-sand", "m³"],
                    ["Paint Required", "result-paint", "litres"],
                    ["Paint Area", "result-paint-area", "m²"]
                ];

                function readReportFields(fields) {
                    return fields.map(([label, id, unit]) => {

                        const element = document.getElementById(id);

                        if (!element || !element.textContent.trim()) {
                            throw new Error(
                                `Missing calculation result: ${label}. Please recalculate.`
                            );
                        }

                        return {
                            label,
                            value: element.textContent.trim(),
                            unit
                        };

                    });
                }

                const geometry = readReportFields(geometryFields);
                const materialData = readReportFields(materialFields);

                const costTotalElement =
                    document.getElementById("cost-total");

                const costResults =
                    document.getElementById("cost-results");

                const costTotal =
                    costResults &&
                    !costResults.hidden &&
                    costTotalElement
                        ? costTotalElement.textContent.trim()
                        : "Not calculated";

                const budgetResults =
                    document.getElementById("budget-results");

                const budgetSummary =
                    budgetResults && !budgetResults.hidden
                        ? document.getElementById("budget-status").textContent
                        : "Not calculated";

                const comparisonResults =
                    document.getElementById("comparison-results");

                const comparisonSummary =
                    comparisonResults && !comparisonResults.hidden
                        ? document.getElementById("comparison-details").innerText
                        : "Not calculated";

                const now = new Date().toLocaleString("en-IN");

                const lines = [
                    "QUANTMATH - CONSTRUCTION ESTIMATION REPORT",
                    "================================================",
                    "",
                    `Project Name: ${projectName}`,
                    `Project Location: ${location || "Not provided"}`,
                    `Report Generated: ${now}`,
                    "",
                    "1. BUILDING GEOMETRY",
                    "------------------------------------------------"
                ];

                geometry.forEach(item => {
                    lines.push(
                        `${item.label}: ${item.value} ${item.unit}`
                    );
                });

                lines.push(
                    "",
                    "2. MATERIAL ESTIMATION",
                    "------------------------------------------------"
                );

                materialData.forEach(item => {
                    lines.push(
                        `${item.label}: ${item.value} ${item.unit}`
                    );
                });

                lines.push(
                    "",
                    "3. COST ANALYSIS",
                    "------------------------------------------------",
                    `Total Material Cost: ${costTotal}`,
                    "",
                    "4. BUDGET OPTIMIZATION",
                    "------------------------------------------------",
                    budgetSummary,
                    "",
                    "5. SUPPLIER COMPARISON",
                    "------------------------------------------------",
                    comparisonSummary,
                    "",
                    "6. CALCULATION ASSUMPTIONS",
                    "------------------------------------------------",
                    "Tile wastage, plaster thickness, cement-sand ratio,",
                    "paint coverage and other material assumptions depend",
                    "on the inputs and defaults used in the application.",
                    "",
                    "DISCLAIMER",
                    "------------------------------------------------",
                    "This is a preliminary mathematical estimate, not a",
                    "certified construction quotation. Actual quantities",
                    "and costs may vary based on site conditions, design,",
                    "material specifications, labour and supplier rates."
                );

                generatedReportText = lines.join("\n");

                const previewHTML = `
                    <h3>${escapeHTML(projectName)}</h3>

                    <p>
                        <strong>Location:</strong>
                        ${escapeHTML(location || "Not provided")}
                    </p>

                    <p>
                        <strong>Generated:</strong>
                        ${escapeHTML(now)}
                    </p>

                    <h4 class="report-heading">Building Geometry</h4>

                    <table class="report-table">
                        ${geometry.map(item => `
                            <tr>
                                <td>${item.label}</td>
                                <td>${item.value} ${item.unit}</td>
                            </tr>
                        `).join("")}
                    </table>

                    <h4 class="report-heading">Material Estimation</h4>

                    <table class="report-table">
                        ${materialData.map(item => `
                            <tr>
                                <td>${item.label}</td>
                                <td>${item.value} ${item.unit}</td>
                            </tr>
                        `).join("")}
                    </table>

                    <h4 class="report-heading">Cost Analysis</h4>
                    <p class="report-total">${escapeHTML(costTotal)}</p>

                    <h4 class="report-heading">Budget Optimization</h4>
                    <p>${escapeHTML(budgetSummary)}</p>

                    <h4 class="report-heading">Supplier Comparison</h4>
                    <pre>${escapeHTML(comparisonSummary)}</pre>

                    <p>
                        <strong>Note:</strong>
                        This is a preliminary estimate and not a certified
                        construction quotation.
                    </p>
                `;

                document.getElementById("report-content").innerHTML =
                    previewHTML;

                preview.hidden = false;

            } catch (err) {
                generatedReportText = "";
                error.textContent = err.message;
                error.hidden = false;
            }

        });
    }


    // ==========================================
    // 10. DOWNLOAD PROJECT REPORT
    // ==========================================

    const downloadReportBtn =
        document.getElementById("download-report-btn");

    if (downloadReportBtn) {
        downloadReportBtn.addEventListener("click", () => {

            if (!generatedReportText) {
                return;
            }

            const blob = new Blob(
                [generatedReportText],
                { type: "text/plain;charset=utf-8" }
            );

            const url = URL.createObjectURL(blob);

            const projectName =
                document.getElementById("report-project-name").value.trim();

            const safeFileName = projectName
                .replace(/[^a-z0-9-_]/gi, "_")
                .replace(/_+/g, "_");

            const link = document.createElement("a");

            link.href = url;
            link.download =
                `${safeFileName || "QuantMath"}_Report.txt`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

        });
    }

});
