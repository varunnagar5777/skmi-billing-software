// LOGIN CHECK
if (
    localStorage.getItem("isLoggedIn") !== "true" &&
    !window.location.pathname.includes("auth.html")
) {
    window.location.href = "auth.html";
}

function logout() {
    localStorage.removeItem("isLoggedIn");
    window.location.href = "auth.html";
}

// ===============================
// GLOBAL
// ===============================
let items = [];
let extraChargesList = [];

// ===============================
// HELPERS
// ===============================
function getProducts() {
    return JSON.parse(localStorage.getItem("products")) || [];
}

function setProducts(products) {
    localStorage.setItem("products", JSON.stringify(products));
}

function getProductPrice(product) {
    return Number(product.sellingPrice || product.price || 0);
}

function getProductUom(product) {
    return product.uom || "Box";
}

// ===============================
// DISPLAY PRODUCTS
// ===============================
function displayProducts() {
    let products = getProducts();
    let list = document.getElementById("productList");

    if (!list) return;

    list.innerHTML = "";

    products.forEach((p, index) => {
        let price = getProductPrice(p);

        list.innerHTML += `
            <li>
                <strong>${index + 1}. ${p.name}</strong><br>
                Category: ${p.category || "-"}<br>
                Selling Price: ₹${price} per ${getProductUom(p)}<br>
                Stock: ${p.stock || 0} ${getProductUom(p)}<br>
                GST: ${p.gst || 0}%<br>
                HSN: ${p.hsn || "-"}<br>
                Size: ${p.size || "-"}<br>
                Brand: ${p.brand || "-"}
            </li>
        `;
    });
}

// ===============================
// PRODUCT DETAILS
// ===============================
function showProductDetailsByIndex(index, fillSearch = false) {
    let products = getProducts();
    let p = products[index];

    if (!p) return;

    let stockBox = document.getElementById("stockBox");
    if (stockBox) {
        stockBox.value = p.stock || 0;
    }

    let stockDisplay = document.getElementById("stockDisplay");
    if (stockDisplay) {
        stockDisplay.innerText = "Stock: " + (p.stock || 0) + " " + getProductUom(p);
    }

    if (fillSearch) {
        let productSearch = document.getElementById("productSearch");
        if (productSearch) {
            productSearch.value = p.name;
        }
    }

    let productSelect = document.getElementById("productSelect");
    if (productSelect) {
        productSelect.value = index;
    }
}

function clearProductDetails() {
    let stockBox = document.getElementById("stockBox");
    if (stockBox) {
        stockBox.value = "";
    }

    let stockDisplay = document.getElementById("stockDisplay");
    if (stockDisplay) {
        stockDisplay.innerText = "Stock: 0";
    }
}

function refreshSelectedProductStock(productName) {
    let products = getProducts();
    let p = products.find(prod => prod.name === productName);

    if (!p) return;

    let stockBox = document.getElementById("stockBox");
    if (stockBox) {
        stockBox.value = p.stock || 0;
    }

    let stockDisplay = document.getElementById("stockDisplay");
    if (stockDisplay) {
        stockDisplay.innerText = "Stock: " + (p.stock || 0) + " " + getProductUom(p);
    }
}

// ===============================
// SEARCH PRODUCT
// ===============================
document.getElementById("productSearch")?.addEventListener("input", function () {
    let value = this.value.toLowerCase().trim();
    let select = document.getElementById("productSelect");
    let products = getProducts();

    if (!select) return;

    if (!value) {
        select.style.display = "none";
        select.innerHTML = "";
        clearProductDetails();
        return;
    }

    let filtered = products
        .map((p, index) => ({ ...p, realIndex: index }))
        .filter(p => (p.name || "").toLowerCase().includes(value));

    select.innerHTML = "";

    filtered.forEach(p => {
        select.innerHTML += `<option value="${p.realIndex}">${p.name}</option>`;
    });

    if (filtered.length > 0) {
        select.style.display = "block";
        showProductDetailsByIndex(filtered[0].realIndex, false);
    } else {
        select.style.display = "none";
        clearProductDetails();
    }
});

// ===============================
// PRODUCT SELECT
// ===============================
document.getElementById("productSelect")?.addEventListener("change", function () {
    let index = this.value;
    showProductDetailsByIndex(index, true);
    this.style.display = "none";
});

// ===============================
// ADD ITEM TO BILL
// ===============================
function addItem() {
    let productSelect = document.getElementById("productSelect");
    let index = productSelect?.value;

    let products = getProducts();
    let p = products[index];

    if (!p) {
        alert("Select product");
        return;
    }

    let qty = parseInt(document.getElementById("qty")?.value || 0);

    if (!qty || qty <= 0) {
        alert("Enter valid quantity");
        return;
    }

    if (qty > Number(p.stock || 0)) {
        alert("Not enough stock");
        return;
    }

    let price = getProductPrice(p);
    let gst = Number(p.gst || 0);

    if (price <= 0) {
        alert("Product selling price is missing. Please edit product and add selling price.");
        return;
    }

    let subtotal = price * qty;
    let gstAmount = 0;
    let total = 0;

    if (p.sellingTaxType === "withTax") {
        subtotal = (price * qty) / (1 + gst / 100);
        gstAmount = (price * qty) - subtotal;
        total = price * qty;
    } else {
        gstAmount = subtotal * gst / 100;
        total = subtotal + gstAmount;
    }

    items.push({
        name: p.name || "Unnamed Product",
        price,
        qty,
        gst,
        hsn: p.hsn || "-",
        uom: getProductUom(p),
        size: p.size || "-",
        weight: p.weight || "-",
        subtotal,
        gstAmount,
        total
    });

    p.stock = Number(p.stock || 0) - qty;
    setProducts(products);

    refreshSelectedProductStock(p.name);

    if (document.getElementById("qty")) {
        document.getElementById("qty").value = "";
    }

    updateUI();
}

// ===============================
// DELETE ITEM
// ===============================
function deleteItem(i) {
    let products = getProducts();
    let item = items[i];

    if (!item) return;

    let p = products.find(x => x.name === item.name);
    if (p) {
        p.stock = Number(p.stock || 0) + Number(item.qty || 0);
    }

    items.splice(i, 1);
    setProducts(products);

    refreshSelectedProductStock(item.name);
    updateUI();
}

// ===============================
// EXTRA CHARGES
// ===============================
function addExtraCharge() {
    let container = document.getElementById("extraChargesContainer");
    if (!container) return;

    let index = extraChargesList.length;

    let div = document.createElement("div");
    div.className = "extra-charge-row";
    div.innerHTML = `
        <input type="text" placeholder="Reason" id="extraName${index}">
        <input type="number" placeholder="Amount" id="extraAmount${index}">
        <button type="button" onclick="removeExtraCharge(${index}, this)">❌</button>
        <br><br>
    `;

    container.appendChild(div);
    extraChargesList.push({ name: "", amount: 0 });
}

function removeExtraCharge(index, btn) {
    extraChargesList.splice(index, 1);
    btn.parentElement.remove();
    updateUI();
}

document.getElementById("extraToggle")?.addEventListener("change", function () {
    let section = document.getElementById("extraSection");
    if (!section) return;

    if (this.checked) {
        section.style.display = "block";
    } else {
        section.style.display = "none";
        extraChargesList = [];
        let container = document.getElementById("extraChargesContainer");
        if (container) {
            container.innerHTML = "";
        }
        updateUI();
    }
});

// ===============================
// CALCULATION
// ===============================
function calculateFinalTotal() {
    let subtotal = 0;
    let totalGST = 0;

    items.forEach(i => {
        subtotal += Number(i.subtotal || 0);
        totalGST += Number(i.gstAmount || 0);
    });

    let extra = 0;
    extraChargesList.forEach((e, i) => {
        let name = document.getElementById(`extraName${i}`)?.value || "";
        let amount = Number(document.getElementById(`extraAmount${i}`)?.value || 0);

        extraChargesList[i] = { name, amount };
        extra += amount;
    });

    let discount = Number(document.getElementById("discount")?.value || 0);
    let type = document.getElementById("discountType")?.value || "";

    let amount = subtotal + totalGST;

    if (type === "before") {
        let taxable = subtotal - discount;
        if (taxable < 0) taxable = 0;

        let gstRate = subtotal > 0 ? totalGST / subtotal : 0;
        amount = taxable + (taxable * gstRate);
    } else if (type === "after") {
        amount = (subtotal + totalGST) - discount;
    }

    amount += extra;

    if (amount < 0) amount = 0;

    let rounded = Math.round(amount);
    let roundOff = rounded - amount;

    let cgst = totalGST / 2;
    let sgst = totalGST / 2;

    if (document.getElementById("subtotalValue")) document.getElementById("subtotalValue").innerText = subtotal.toFixed(2);
    if (document.getElementById("cgstValue")) document.getElementById("cgstValue").innerText = cgst.toFixed(2);
    if (document.getElementById("sgstValue")) document.getElementById("sgstValue").innerText = sgst.toFixed(2);
    if (document.getElementById("gstValue")) document.getElementById("gstValue").innerText = totalGST.toFixed(2);
    if (document.getElementById("discountValue")) document.getElementById("discountValue").innerText = discount.toFixed(2);
    if (document.getElementById("extraValue")) document.getElementById("extraValue").innerText = extra.toFixed(2);
    if (document.getElementById("roundOffValue")) document.getElementById("roundOffValue").innerText = roundOff.toFixed(2);
    if (document.getElementById("grandTotal")) document.getElementById("grandTotal").innerText = "Grand Total: ₹" + rounded.toFixed(2);

    let paidAmount = Number(document.getElementById("paidAmount")?.value || 0);
    let balance = rounded - paidAmount;
    if (balance < 0) balance = 0;

    let paymentStatus = "Unpaid";
    if (paidAmount === 0) {
        paymentStatus = "Unpaid";
    } else if (paidAmount >= rounded) {
        paymentStatus = "Paid";
    } else {
        paymentStatus = "Partially Paid";
    }

    if (document.getElementById("balanceAmount")) {
        document.getElementById("balanceAmount").value = balance.toFixed(2);
    }
    if (document.getElementById("paymentStatus")) {
        document.getElementById("paymentStatus").value = paymentStatus;
    }
    if (document.getElementById("statusPreview")) {
        document.getElementById("statusPreview").innerText = paymentStatus;
    }
    if (document.getElementById("modePreview")) {
        document.getElementById("modePreview").innerText =
            document.getElementById("paymentMode")?.value || "-";
    }
    if (document.getElementById("paidPreview")) {
        document.getElementById("paidPreview").innerText = paidAmount.toFixed(2);
    }
    if (document.getElementById("balancePreview")) {
        document.getElementById("balancePreview").innerText = balance.toFixed(2);
    }

    return {
        subtotal,
        totalGST,
        cgst,
        sgst,
        discount,
        extra,
        roundOff,
        finalTotal: rounded,
        paidAmount,
        balance,
        paymentStatus
    };
}

// ===============================
// UPDATE UI
// ===============================
function updateUI() {
    let bill = document.getElementById("bill");
    if (!bill) return;

    bill.innerHTML = "";

    items.forEach((i, idx) => {
        bill.innerHTML += `
        <tr>
            <td>${idx + 1}</td>
            <td>${i.name}</td>
            <td>${i.hsn}</td>
            <td>${i.uom}</td>
            <td>${i.size}</td>
            <td>${i.weight}</td>
            <td contenteditable="true" onblur="updateCell(${idx}, 'price', this.innerText)">${i.price}</td>
            <td contenteditable="true" onblur="updateCell(${idx}, 'qty', this.innerText)">${i.qty}</td>
            <td contenteditable="true" onblur="updateCell(${idx}, 'gst', this.innerText)">${i.gst}</td>
            <td>₹${i.total.toFixed(2)}</td>
            <td><button onclick="deleteItem(${idx})">❌</button></td>
        </tr>`;
    });

    calculateFinalTotal();
}

// ===============================
// INLINE CELL UPDATE
// ===============================
function updateCell(index, field, value) {
    let item = items[index];
    if (!item) return;

    let products = getProducts();
    let product = products.find(p => p.name === item.name);

    let newValue = parseFloat(value);

    if (isNaN(newValue) || newValue <= 0) {
        alert("Invalid value");
        updateUI();
        return;
    }

    if (field === "qty") {
        if (product) {
            product.stock = Number(product.stock || 0) + Number(item.qty || 0);

            if (newValue > product.stock) {
                alert("Not enough stock");
                product.stock -= item.qty;
                updateUI();
                return;
            }

            product.stock -= newValue;
        }

        item.qty = newValue;
    }

    if (field === "price") {
        item.price = newValue;
    }

    if (field === "gst") {
        item.gst = newValue;
    }

    let subtotal = item.price * item.qty;
    let gstAmount = subtotal * item.gst / 100;
    let total = subtotal + gstAmount;

    item.subtotal = subtotal;
    item.gstAmount = gstAmount;
    item.total = total;

    setProducts(products);

    refreshSelectedProductStock(item.name);
    updateUI();
}

document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.isContentEditable) {
        e.preventDefault();
        e.target.blur();
    }
});

// ===============================
// GENERATE INVOICE
// ===============================
function generateInvoice() {
    let name = document.getElementById("customerName")?.value || "-";
    let phone = document.getElementById("customerPhone")?.value || "-";
    let address = document.getElementById("deliveryAddress")?.value || "N/A";

    let invoiceNo = document.getElementById("invoiceNo")?.value || ("INV-" + Date.now());

    let transport = document.getElementById("transportSelect")?.value || "-";
    if (transport === "Other") {
        transport = document.getElementById("customTransport")?.value || "-";
    }

    let vehicle = document.getElementById("vehicleNumber")?.value || "-";
    let driver = document.getElementById("driverName")?.value || "-";

    let calc = calculateFinalTotal();

    let paidAmount = Number(document.getElementById("paidAmount")?.value || 0);
    let balance = calc.finalTotal - paidAmount;
    if (balance < 0) balance = 0;

    let paymentStatus = document.getElementById("paymentStatus")?.value || calc.paymentStatus;

    let data = {
        invoiceNo,
        name,
        phone,
        address,
        transport,
        vehicle,
        driver,
        items,
        extraChargesList,
        ...calc,
        paymentMode: document.getElementById("paymentMode")?.value || "-",
        paymentStatus,
        paidAmount,
        balance,
        date: document.getElementById("invoiceDate")?.value || new Date().toLocaleDateString()
    };

    localStorage.setItem("invoiceData", JSON.stringify(data));

    let history = JSON.parse(localStorage.getItem("invoiceHistory")) || [];
    history.push(data);
    localStorage.setItem("invoiceHistory", JSON.stringify(history));

    window.location.href = "invoice.html";
}

// ===============================
// DISCOUNT BOX TOGGLE
// ===============================
document.getElementById("discountType")?.addEventListener("change", function () {
    let box = document.getElementById("discountBox");

    if (this.value === "before" || this.value === "after") {
        if (box) box.style.display = "block";
    } else {
        if (box) box.style.display = "none";
        if (document.getElementById("discount")) {
            document.getElementById("discount").value = "";
        }
        updateUI();
    }
});

// ===============================
// TRANSPORT OTHER TOGGLE
// ===============================
document.getElementById("transportSelect")?.addEventListener("change", function () {
    let custom = document.getElementById("customTransport");
    if (!custom) return;

    if (this.value === "Other") {
        custom.style.display = "block";
    } else {
        custom.style.display = "none";
    }
});

// ===============================
// AUTO UPDATE
// ===============================
document.getElementById("discount")?.addEventListener("input", updateUI);
document.getElementById("paidAmount")?.addEventListener("input", updateUI);
document.getElementById("paymentMode")?.addEventListener("change", updateUI);
document.getElementById("paymentStatus")?.addEventListener("change", updateUI);

// ===============================
// INVOICE NUMBER
// ===============================
function generateInvoiceNumber() {
    let count = localStorage.getItem("invoiceCount") || 1;
    let invoiceNoInput = document.getElementById("invoiceNo");

    if (invoiceNoInput && !invoiceNoInput.value) {
        invoiceNoInput.value = "INV-" + String(count).padStart(4, "0");
    }

    localStorage.setItem("invoiceCount", parseInt(count) + 1);
}

// ===============================
// LOAD
// ===============================
window.onload = function () {
    generateInvoiceNumber();
    updateUI();
    displayProducts();
};