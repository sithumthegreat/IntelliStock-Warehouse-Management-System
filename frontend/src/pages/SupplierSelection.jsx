
import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getSupplierComparisons } from "../api/supplierComparisonApi";

const STORAGE_KEY = "intellistock_purchase_orders";
const trackingSteps = ["Accepted", "In transit", "Delivered"];

const currency = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-US")}`;

const initialOrders = [
  {
    number: "PO-2026-045",
    supplier: "Ceylon Wholesale Ltd.",
    itemName: "Premium Arabica Coffee",
    quantity: 1,
    unitPrice: 95000,
    value: 95000,
    approvalStatus: "Pending",
    rejectionReason: "",
    trackingStatus: "Pending",
    date: "09/12/2026",
    customer: "Customer account",
    replacesOrderNumber: null,
  },
  {
    number: "PO-2026-041",
    supplier: "Ceylon Wholesale Ltd.",
    itemName: "Organic Green Tea",
    quantity: 4,
    unitPrice: 46625,
    value: 186500,
    approvalStatus: "Pending",
    rejectionReason: "",
    trackingStatus: "Pending",
    date: "09/12/2026",
    customer: "Customer account",
    replacesOrderNumber: null,
  },
  {
    number: "PO-2026-040",
    supplier: "Metro Distributors",
    itemName: "Packaging Materials",
    quantity: 2,
    unitPrice: 37100,
    value: 74200,
    approvalStatus: "Accepted",
    rejectionReason: "",
    trackingStatus: "Accepted",
    date: "09/12/2026",
    customer: "Customer account",
    replacesOrderNumber: null,
  },
];

function loadOrders() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialOrders;
  } catch {
    return initialOrders;
  }
}

function StatusBadge({ status }) {
  const styles = {
    Pending: "bg-amber-50 text-amber-700",
    Accepted: "bg-emerald-50 text-emerald-700",
    Rejected: "bg-red-50 text-red-700",
    "In transit": "bg-blue-50 text-blue-700",
    Delivered: "bg-green-50 text-green-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function StatCard({ title, value, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <h3 className="mt-2 text-3xl font-bold text-slate-900">{value}</h3>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </div>
  );
}

// --------------------------------------------------
// SUPPLIER COMPARISON
// --------------------------------------------------

function SupplierComparison({ comparisonData }) {
  const products = [
    ...new Set(comparisonData.map((item) => item.productName)),
  ];

  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (products.length > 0 && !products.includes(selectedProduct)) {
      setSelectedProduct(products[0]);
    }
  }, [comparisonData, selectedProduct]);

  const comparison = comparisonData
    .filter((item) => item.productName === selectedProduct)
    .map((item) => ({
      ...item,
      name: item.companyName,
      unitPrice: Number(item.unitPrice),
      leadDays: Number(item.leadTimeDays),
      overallScore:
        item.overallScore === null || item.overallScore === undefined
          ? null
          : Number(item.overallScore),
      totalCost: Number(item.unitPrice) * quantity,
    }));

  const scoredSuppliers = [...comparison].sort((a, b) => {
    if (a.overallScore === null) return 1;
    if (b.overallScore === null) return -1;
    return b.overallScore - a.overallScore;
  });

  const recommended = scoredSuppliers.find(
    (supplier) => supplier.overallScore !== null
  );

  const cheapest = [...comparison].sort(
    (a, b) => a.unitPrice - b.unitPrice
  )[0];

  const fastest = [...comparison].sort(
    (a, b) => a.leadDays - b.leadDays
  )[0];

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Supplier comparison
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Compare supplier performance, prices and delivery lead times.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:w-[440px]">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Product
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {products.map((product) => (
                <option key={product} value={product}>
                  {product}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Required quantity
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {comparison.length === 0 ? (
        <p className="p-6 text-sm text-slate-500">
          No suppliers offer this product in the comparison data.
        </p>
      ) : (
        <>
          {recommended && (
            <div className="mx-5 mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div>
                <p className="text-xs font-bold uppercase text-blue-600">
                  Recommended supplier
                </p>
                <h3 className="mt-1 font-bold text-slate-900">
                  {recommended.name}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Highest recorded evaluation score for {selectedProduct}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Overall score</p>
                <p className="text-2xl font-bold text-blue-700">
                  {recommended.overallScore}/100
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 p-5 md:grid-cols-3">
            {recommended && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-bold uppercase text-emerald-700">
                  Best overall score
                </p>
                <p className="mt-3 font-bold">{recommended.name}</p>
                <p className="mt-1 text-sm text-emerald-700">
                  {recommended.overallScore}/100
                </p>
              </div>
            )}

            {cheapest && (
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Lowest unit price
                </p>
                <p className="mt-3 font-bold">{cheapest.name}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {currency(cheapest.unitPrice)}
                </p>
              </div>
            )}

            {fastest && (
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Fastest delivery
                </p>
                <p className="mt-3 font-bold">{fastest.name}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {fastest.leadDays} days
                </p>
              </div>
            )}
          </div>

          <div className="overflow-x-auto border-t border-slate-100">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-4 py-4">Unit price</th>
                  <th className="px-4 py-4">Total cost</th>
                  <th className="px-4 py-4">Lead time</th>
                  <th className="px-4 py-4">Overall score</th>
                  <th className="px-5 py-4">Preferred</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scoredSuppliers.map((supplier) => (
                  <tr
                    key={`${supplier.supplierId}-${supplier.productId}`}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-5 font-semibold">
                      {supplier.name}
                      {recommended?.supplierId === supplier.supplierId && (
                        <span className="mt-1 block text-xs font-bold text-emerald-600">
                          Recommended
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-5">
                      {currency(supplier.unitPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-5 font-semibold">
                      {currency(supplier.totalCost)}
                    </td>
                    <td className="px-4 py-5">{supplier.leadDays} days</td>
                    <td className="px-4 py-5 font-bold text-blue-700">
                      {supplier.overallScore === null
                        ? "Not evaluated"
                        : `${supplier.overallScore}/100`}
                    </td>
                    <td className="px-5 py-5">
                      {supplier.preferred ? "Yes" : "No"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="px-5 pb-5 text-xs text-slate-400">
            Prices, lead times and evaluation scores are retrieved from the
            connected database. Delivery percentages and payment terms are not
            included in the current API response.
          </p>
        </>
      )}
    </section>
  );
}

// --------------------------------------------------
// CREATE PURCHASE ORDER MODAL
// --------------------------------------------------

function CreateOrderModal({
  sourceOrder,
  onClose,
  onSubmit,
  comparisonData,
  preferredSupplier,
  isReplacement = false,
}) {
  const availableSuppliers = [
    ...new Set(
      comparisonData
        .filter(
          (item) =>
            !isReplacement || item.companyName !== sourceOrder.supplier
        )
        .map((item) => item.companyName)
    ),
  ];

  const availableProducts = [
    ...new Set(comparisonData.map((item) => item.productName)),
  ];

  const initialSupplier =
    availableSuppliers.find((name) => name === preferredSupplier) ||
    availableSuppliers.find((name) => name !== sourceOrder.supplier) ||
    availableSuppliers[0] ||
    "";

  const [supplier, setSupplier] = useState(initialSupplier);
  const [itemName, setItemName] = useState(
    availableProducts.includes(sourceOrder.itemName)
      ? sourceOrder.itemName
      : availableProducts[0] || ""
  );
  const [quantity, setQuantity] = useState(String(sourceOrder.quantity));
  const [manualPrice, setManualPrice] = useState("");

  const selectedSupplierProduct = comparisonData.find(
    (item) =>
      item.companyName === supplier && item.productName === itemName
  );

  const unitPrice = selectedSupplierProduct
    ? Number(selectedSupplierProduct.unitPrice)
    : Number(manualPrice || 0);

  const total =
    Math.max(0, Number(quantity) || 0) * Math.max(0, unitPrice);

  const changeSupplier = (name) => {
    setSupplier(name);
    setManualPrice("");
  };

  const changeProduct = (product) => {
    setItemName(product);
    setManualPrice("");
  };

  const submit = (e) => {
    e.preventDefault();

    if (!supplier) {
      alert("Please select a supplier.");
      return;
    }

    if (isReplacement && supplier === sourceOrder.supplier) {
      alert("Please select a different supplier.");
      return;
    }

    if (Number(quantity) <= 0 || unitPrice <= 0) {
      alert("Please enter a valid quantity and unit price.");
      return;
    }

    onSubmit({
      supplier,
      itemName,
      quantity: Number(quantity),
      unitPrice,
      value: total,
      replacesOrderNumber: isReplacement ? sourceOrder.number : null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-xl rounded-2xl bg-white p-7 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold">
              {isReplacement
                ? "Create replacement purchase order"
                : "Create purchase order"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {isReplacement
                ? `Replace rejected order ${sourceOrder.number} with a new supplier.`
                : "Confirm the details before sending this order to the supplier."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-2xl text-slate-400"
          >
            ×
          </button>
        </div>

        {isReplacement && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm">
            <p className="font-bold text-red-800">
              Original order: {sourceOrder.number}
            </p>
            <p className="mt-1 text-red-700">
              Rejected by {sourceOrder.supplier}
            </p>
            <p className="mt-1 text-red-700">
              Reason: {sourceOrder.rejectionReason || "No reason provided."}
            </p>
          </div>
        )}

        {availableSuppliers.length === 0 ? (
          <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            No alternative suppliers are available.
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                {isReplacement ? "Alternative supplier" : "Supplier"}
              </label>
              <select
                value={supplier}
                onChange={(e) => changeSupplier(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3"
              >
                {availableSuppliers.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Product
              </label>
              <select
                value={itemName}
                onChange={(e) => changeProduct(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-4 py-3"
              >
                {availableProducts.map((product) => (
                  <option key={product} value={product}>
                    {product}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-4 py-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Unit price (Rs.)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={selectedSupplierProduct ? unitPrice : manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  readOnly={Boolean(selectedSupplierProduct)}
                  className="w-full rounded-lg border border-slate-200 px-4 py-3"
                />
                <p className="mt-1 text-xs text-slate-400">
                  {selectedSupplierProduct
                    ? "Price retrieved from Neon database."
                    : "No database price available. Enter the price manually."}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-blue-50 p-5">
              <p className="text-sm text-slate-600">Total order value</p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {currency(total)}
              </p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {isReplacement
                ? "The replacement order will be linked to the rejected PO and sent to the new supplier with Pending status."
                : "This order will be sent to the selected supplier with Pending approval status."}
            </div>
          </div>
        )}

        <div className="mt-7 flex justify-end gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-5 py-3 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={availableSuppliers.length === 0}
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isReplacement ? "Send replacement order" : "Send to Supplier"}
          </button>
        </div>
      </form>
    </div>
  );
}

// --------------------------------------------------
// ORDER DETAILS
// --------------------------------------------------

function OrderDetails({ order, orders, onBack, onCreateReplacement }) {
  const replacement = orders.find(
    (item) => item.replacesOrderNumber === order.number
  );

  const originalOrder = order.replacesOrderNumber
    ? orders.find((item) => item.number === order.replacesOrderNumber)
    : null;

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
      >
        ← Back to purchase orders
      </button>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Purchase order</p>
            <h2 className="mt-1 text-2xl font-bold">{order.number}</h2>
            <p className="mt-2 text-sm text-slate-500">
              Created on {order.date}
            </p>
          </div>
          <StatusBadge status={order.approvalStatus} />
        </div>

        {order.replacesOrderNumber && (
          <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <p className="text-sm font-bold text-blue-900">
              Replacement purchase order
            </p>
            <p className="mt-1 text-sm text-blue-800">
              This order replaces rejected purchase order{" "}
              <strong>{order.replacesOrderNumber}</strong>.
            </p>
            {originalOrder && (
              <p className="mt-1 text-xs text-blue-700">
                Original supplier: {originalOrder.supplier}
              </p>
            )}
          </div>
        )}

        {replacement && (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">
              Replacement order created
            </p>
            <p className="mt-1 text-sm text-amber-800">
              This order was replaced by {replacement.number}, assigned to{" "}
              {replacement.supplier}.
            </p>
          </div>
        )}

        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Supplier", order.supplier],
            ["Customer", order.customer],
            ["Product", order.itemName],
            ["Quantity", order.quantity],
            ["Unit price", currency(order.unitPrice)],
            ["Total value", currency(order.value)],
            ["Tracking status", order.trackingStatus],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-sm font-semibold">{value}</p>
            </div>
          ))}
        </div>

        {order.approvalStatus === "Rejected" && (
          <div className="mt-6 rounded-lg bg-red-50 p-4">
            <p className="text-sm font-bold text-red-700">
              Supplier rejection reason
            </p>
            <p className="mt-1 text-sm text-red-700">
              {order.rejectionReason || "No reason provided."}
            </p>

            {!replacement && onCreateReplacement && (
              <button
                onClick={() => onCreateReplacement(order)}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Create replacement order
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

// --------------------------------------------------
// WAREHOUSE MANAGER PORTAL
// --------------------------------------------------

function ManagerPortal({
  orders,
  onCreateFromOrder,
  onCreateReplacement,
  onView,
  comparisonData,
}) {
  const pending = orders.filter(
    (order) => order.approvalStatus === "Pending"
  ).length;

  const accepted = orders.filter(
    (order) => order.approvalStatus === "Accepted"
  ).length;

  const rejected = orders.filter(
    (order) => order.approvalStatus === "Rejected"
  ).length;

  const replacementCount = orders.filter(
    (order) => order.replacesOrderNumber
  ).length;

  const supplierNames = [
    ...new Set(comparisonData.map((item) => item.companyName)),
  ];

  // Each purchase order has its own supplier selection.
  const [selectedSuppliers, setSelectedSuppliers] = useState({});

  useEffect(() => {
    setSelectedSuppliers((previous) => {
      const updated = { ...previous };

      orders.forEach((order) => {
        if (!updated[order.number]) {
          updated[order.number] = supplierNames.includes(order.supplier)
            ? order.supplier
            : supplierNames[0] || "";
        }
      });

      return updated;
    });
  }, [orders, comparisonData]);

  const handleSupplierChange = (orderNumber, supplierName) => {
    setSelectedSuppliers((previous) => ({
      ...previous,
      [orderNumber]: supplierName,
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          PROCUREMENT WORKSPACE
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Supplier Selection & Procurement
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Compare suppliers, create purchase orders and monitor supplier responses.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-4">
        <StatCard
          title="Pending responses"
          value={pending}
          description="Waiting for supplier action"
        />
        <StatCard
          title="Accepted orders"
          value={accepted}
          description="Accepted by suppliers"
        />
        <StatCard
          title="Rejected orders"
          value={rejected}
          description="Require follow-up"
        />
        <StatCard
          title="Replacement orders"
          value={replacementCount}
          description="Created after rejection"
        />
      </div>

      <SupplierComparison comparisonData={comparisonData} />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="p-5">
          <h2 className="font-bold text-slate-800">Purchase orders</h2>
          <p className="mt-1 text-sm text-slate-500">
            Select suppliers, view orders and create purchase orders.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">PO Number</th>
                <th className="px-5 py-4">Supplier</th>
                <th className="px-5 py-4">Product</th>
                <th className="px-5 py-4">Quantity</th>
                <th className="px-5 py-4">Value</th>
                <th className="px-5 py-4">Supplier response</th>
                <th className="px-5 py-4">Tracking</th>
                <th className="px-5 py-4">Replaces</th>
                <th className="px-5 py-4">View</th>
                <th className="px-5 py-4">Create purchase order</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => {
                const replacement = orders.find(
                  (item) => item.replacesOrderNumber === order.number
                );

                const isRejected = order.approvalStatus === "Rejected";

                return (
                  <tr
                    key={order.number}
                    className="border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-5 py-5 font-bold">
                      {order.number}
                    </td>

                    <td className="px-5 py-5">
                      <select
                        value={selectedSuppliers[order.number] || ""}
                        onChange={(e) =>
                          handleSupplierChange(
                            order.number,
                            e.target.value
                          )
                        }
                        className="w-48 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                      >
                        {supplierNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-5 py-5">{order.itemName}</td>
                    <td className="px-5 py-5">{order.quantity}</td>

                    <td className="whitespace-nowrap px-5 py-5">
                      {currency(order.value)}
                    </td>

                    <td className="px-5 py-5">
                      <StatusBadge status={order.approvalStatus} />
                    </td>

                    <td className="px-5 py-5">
                      <StatusBadge status={order.trackingStatus} />
                    </td>

                    <td className="px-5 py-5">
                      {order.replacesOrderNumber ? (
                        <span className="text-xs font-semibold text-blue-700">
                          {order.replacesOrderNumber}
                        </span>
                      ) : replacement ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          Replaced by {replacement.number}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* VIEW COLUMN */}
                    <td className="px-5 py-5">
                      <button
                        onClick={() => onView(order)}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-100"
                      >
                        View
                      </button>
                    </td>

                    {/* CREATE PURCHASE ORDER COLUMN */}
                    <td className="px-5 py-5">
                      {isRejected ? (
                        !replacement ? (
                          <button
                            onClick={() =>
                              onCreateReplacement(
                                order,
                                selectedSuppliers[order.number]
                              )
                            }
                            className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Create replacement
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Replacement created
                          </span>
                        )
                      ) : (
                        <button
                          onClick={() =>
                            onCreateFromOrder(
                              order,
                              selectedSuppliers[order.number]
                            )
                          }
                          className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Create purchase order
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan="10"
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    No purchase orders available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-400">
          {orders.length} purchase orders
        </div>
      </section>
    </div>
  );
}

// --------------------------------------------------
// SUPPLIER PORTAL
// --------------------------------------------------

function SupplierPortal({ orders, setOrders, onView, comparisonData }) {
  const companies = [
    ...new Set(comparisonData.map((item) => item.companyName)),
  ];

  const [company, setCompany] = useState(companies[0] || "");
  const [rejectionOrder, setRejectionOrder] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    if (companies.length > 0 && !companies.includes(company)) {
      setCompany(companies[0]);
    }
  }, [comparisonData, company]);

  const companyOrders = orders.filter(
    (order) => order.supplier === company
  );

  const pendingOrders = companyOrders.filter(
    (order) => order.approvalStatus === "Pending"
  );

  const acceptedOrders = companyOrders.filter(
    (order) => order.approvalStatus === "Accepted"
  );

  const rejectedOrders = companyOrders.filter(
    (order) => order.approvalStatus === "Rejected"
  );

  const respondToOrder = (number, decision) => {
    if (decision === "Rejected") {
      setRejectionOrder(number);
      setRejectionReason("");
      return;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.number === number
          ? {
              ...order,
              approvalStatus: "Accepted",
              trackingStatus: "Accepted",
              rejectionReason: "",
            }
          : order
      )
    );
  };

  const confirmRejection = (e) => {
    e.preventDefault();

    if (!rejectionReason.trim()) {
      alert("Please provide a reason for rejecting this purchase order.");
      return;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.number === rejectionOrder
          ? {
              ...order,
              approvalStatus: "Rejected",
              trackingStatus: "Pending",
              rejectionReason: rejectionReason.trim(),
            }
          : order
      )
    );

    setRejectionOrder(null);
    setRejectionReason("");
  };

  const updateTracking = (number, trackingStatus) => {
    setOrders((previous) =>
      previous.map((order) =>
        order.number === number
          ? { ...order, trackingStatus }
          : order
      )
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          SUPPLIER WORKSPACE
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Supplier Portal
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Review orders assigned to your company and manage delivery progress.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold">
          Supplier company
        </label>
        <select
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="w-full max-w-md rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
        >
          {companies.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-slate-400">
          Demo selector. The logged-in supplier account can be connected to
          its company in a later authentication update.
        </p>
      </section>

      {pendingOrders.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <span className="text-2xl" aria-hidden="true">🔔</span>
          <div>
            <h3 className="font-bold text-blue-900">
              New purchase orders received!
            </h3>
            <p className="mt-1 text-sm text-blue-700">
              You have {pendingOrders.length} purchase order
              {pendingOrders.length === 1 ? "" : "s"} waiting for your approval.
              Please review and respond.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-4">
        <StatCard title="Total orders" value={companyOrders.length} description="Assigned to this company" />
        <StatCard title="Pending responses" value={pendingOrders.length} description="Awaiting your decision" />
        <StatCard title="Accepted orders" value={acceptedOrders.length} description="Approved for fulfilment" />
        <StatCard title="Rejected orders" value={rejectedOrders.length} description="Orders not accepted" />
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Orders assigned to {company || "supplier"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            New and replacement orders appear here when assigned to this supplier.
          </p>
        </div>

        {companyOrders.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            No purchase orders have been assigned to this supplier yet.
          </div>
        )}

        {companyOrders.map((order) => (
          <article
            key={order.number}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-400">
                  PURCHASE ORDER
                </p>
                <h3 className="mt-1 text-lg font-bold">{order.number}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {order.date} · {order.customer}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <StatusBadge status={order.approvalStatus} />
                <span className="text-xs text-slate-500">
                  Tracking: <strong>{order.trackingStatus}</strong>
                </span>
              </div>
            </div>

            {order.replacesOrderNumber && (
              <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
                This is a replacement for purchase order{" "}
                <strong>{order.replacesOrderNumber}</strong>.
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Product</p>
                <p className="mt-1 text-sm font-semibold">{order.itemName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Quantity</p>
                <p className="mt-1 text-sm font-semibold">{order.quantity}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Unit price</p>
                <p className="mt-1 text-sm font-semibold">{currency(order.unitPrice)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total value</p>
                <p className="mt-1 text-sm font-semibold">{currency(order.value)}</p>
              </div>
            </div>

            {order.approvalStatus === "Pending" && (
              <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                <button
                  onClick={() => respondToOrder(order.number, "Accepted")}
                  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Accept purchase order
                </button>
                <button
                  onClick={() => respondToOrder(order.number, "Rejected")}
                  className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Reject purchase order
                </button>
              </div>
            )}

            {order.approvalStatus === "Rejected" && (
              <div className="mt-5 rounded-lg bg-red-50 p-4">
                <p className="text-sm font-bold text-red-700">
                  Rejection reason
                </p>
                <p className="mt-1 text-sm text-red-700">
                  {order.rejectionReason || "No reason provided."}
                </p>
              </div>
            )}

            {order.approvalStatus === "Accepted" && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="text-sm font-bold">Delivery tracking</p>
                <p className="mt-1 text-xs text-slate-500">
                  Update the latest status of this delivery.
                </p>
                <label className="mt-4 block text-sm font-semibold">
                  Delivery status
                </label>
                <select
                  value={order.trackingStatus}
                  onChange={(e) => updateTracking(order.number, e.target.value)}
                  className="mt-2 w-full max-w-sm rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
                >
                  {trackingSteps.map((step) => (
                    <option key={step}>{step}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <button
                onClick={() => onView(order)}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                View full order details →
              </button>
            </div>
          </article>
        ))}
      </section>

      {rejectionOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={confirmRejection}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-xl font-bold">Reject purchase order</h2>
            <p className="mt-2 text-sm text-slate-500">
              Please explain why you cannot accept this order.
            </p>
            <label className="mt-5 block text-sm font-semibold">
              Rejection reason
            </label>
            <textarea
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter the reason for rejecting this purchase order..."
              rows={4}
              className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectionOrder(null)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Confirm rejection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function SupplierSelection() {
  const { currentUser } = useAuth();
  const role = currentUser?.role;

  const [comparisonData, setComparisonData] = useState([]);
  const [comparisonLoading, setComparisonLoading] = useState(true);
  const [comparisonError, setComparisonError] = useState("");

  const [orders, setOrders] = useState(loadOrders);
  const [modalOrder, setModalOrder] = useState(null);
  const [preferredSupplier, setPreferredSupplier] = useState("");
  const [isReplacement, setIsReplacement] = useState(false);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState(null);

  useEffect(() => {
    const fetchComparisonData = async () => {
      try {
        setComparisonLoading(true);
        setComparisonError("");

        const data = await getSupplierComparisons();

        if (!Array.isArray(data)) {
          throw new Error("Invalid supplier comparison response");
        }

        setComparisonData(data);
      } catch (error) {
        console.error("Supplier comparison loading error:", error);
        setComparisonError(
          "Unable to load supplier comparison data from the database."
        );
      } finally {
        setComparisonLoading(false);
      }
    };

    fetchComparisonData();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  const createOrder = (details) => {
    const year = new Date().getFullYear();

    const highestNumber = orders.reduce((highest, order) => {
      const match = order.number.match(/PO-\d{4}-(\d+)/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    const newOrder = {
      ...details,
      number: `PO-${year}-${String(highestNumber + 1).padStart(3, "0")}`,
      approvalStatus: "Pending",
      rejectionReason: "",
      trackingStatus: "Pending",
      date: new Date().toLocaleDateString("en-GB"),
      customer: "Customer account",
      replacesOrderNumber: details.replacesOrderNumber || null,
    };

    setOrders((previous) => [newOrder, ...previous]);
    setModalOrder(null);
    setPreferredSupplier("");
    setIsReplacement(false);
    setSelectedOrderNumber(null);
  };

  const openCreateOrder = (order, supplierName) => {
    setModalOrder(order);
    setPreferredSupplier(supplierName || "");
    setIsReplacement(false);
  };

  const openReplacementOrder = (rejectedOrder, supplierName) => {
    const alreadyReplaced = orders.some(
      (order) => order.replacesOrderNumber === rejectedOrder.number
    );

    if (alreadyReplaced) {
      alert("A replacement order has already been created for this PO.");
      return;
    }

    setModalOrder(rejectedOrder);
    setPreferredSupplier(supplierName || "");
    setIsReplacement(true);
    setSelectedOrderNumber(null);
  };

  const closeModal = () => {
    setModalOrder(null);
    setPreferredSupplier("");
    setIsReplacement(false);
  };

  if (role !== "Supplier" && role !== "Warehouse Manager") {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-bold">Access unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your current role cannot access this procurement workspace.
        </p>
      </div>
    );
  }

  if (comparisonLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-500">
          Loading supplier comparison data from Neon database...
        </p>
      </div>
    );
  }

  if (comparisonError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-bold text-red-700">
          Supplier comparison loading failed
        </h2>
        <p className="mt-2 text-sm text-red-600">{comparisonError}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const selectedOrder = orders.find(
    (order) => order.number === selectedOrderNumber
  );

  if (selectedOrder) {
    return (
      <OrderDetails
        order={selectedOrder}
        orders={orders}
        onBack={() => setSelectedOrderNumber(null)}
        onCreateReplacement={openReplacementOrder}
      />
    );
  }

  if (role === "Supplier") {
    return (
      <SupplierPortal
        orders={orders}
        setOrders={setOrders}
        comparisonData={comparisonData}
        onView={(order) => setSelectedOrderNumber(order.number)}
      />
    );
  }

  return (
    <>
      <ManagerPortal
        orders={orders}
        comparisonData={comparisonData}
        onCreateFromOrder={openCreateOrder}
        onCreateReplacement={openReplacementOrder}
        onView={(order) => setSelectedOrderNumber(order.number)}
      />

      {modalOrder && (
        <CreateOrderModal
          sourceOrder={modalOrder}
          comparisonData={comparisonData}
          preferredSupplier={preferredSupplier}
          isReplacement={isReplacement}
          onClose={closeModal}
          onSubmit={createOrder}
        />
      )}
    </>
  );
}
