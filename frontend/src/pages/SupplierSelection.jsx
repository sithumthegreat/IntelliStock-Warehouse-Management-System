
import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getSupplierComparisons } from "../api/supplierComparisonApi";
import {
  getPurchaseOrders,
  getPurchaseOrderItems,
  createPurchaseOrder,
} from "../api/purchaseOrderApi";

const trackingSteps = ["Accepted", "In transit", "Delivered"];

const currency = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-US")}`;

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
      {status || "Pending"}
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
    ...new Set(comparisonData.map((item) => item.productName).filter(Boolean)),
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
  currentUserEmail,
  isSubmitting,
  isReplacement = false,
}) {
  const availableSuppliers = [
    ...new Set(
      comparisonData
        .filter(
          (item) =>
            !isReplacement ||
            item.companyName !== sourceOrder?.supplier
        )
        .map((item) => item.companyName)
        .filter(Boolean)
    ),
  ];

  const availableProducts = [
    ...new Set(
      comparisonData.map((item) => item.productName).filter(Boolean)
    ),
  ];

  const initialSupplier =
    availableSuppliers.find((name) => name === preferredSupplier) ||
    availableSuppliers.find((name) => name !== sourceOrder?.supplier) ||
    availableSuppliers[0] ||
    "";

  const [supplier, setSupplier] = useState(initialSupplier);
  const [itemName, setItemName] = useState(
    availableProducts.includes(sourceOrder?.itemName)
      ? sourceOrder.itemName
      : availableProducts[0] || ""
  );
  const [quantity, setQuantity] = useState(
    String(sourceOrder?.quantity || 1)
  );

  const selectedSupplierProduct = comparisonData.find(
    (item) =>
      item.companyName === supplier && item.productName === itemName
  );

  const unitPrice = selectedSupplierProduct
    ? Number(selectedSupplierProduct.unitPrice)
    : 0;

  const total = Math.max(0, Number(quantity) || 0) * unitPrice;

  const submit = async (e) => {
    e.preventDefault();

    if (!supplier || !selectedSupplierProduct) {
      alert(
        "Please select a supplier and product with a price available in the database."
      );
      return;
    }

    if (isReplacement && supplier === sourceOrder?.supplier) {
      alert("Please select a different supplier.");
      return;
    }

    if (!currentUserEmail) {
      alert(
        "Your logged-in email could not be identified. Please sign in again."
      );
      return;
    }

    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= 0 ||
      unitPrice <= 0
    ) {
      alert("Please enter a valid quantity.");
      return;
    }

    await onSubmit({
      supplierId: selectedSupplierProduct.supplierId,
      productId: selectedSupplierProduct.productId,
      supplier,
      itemName,
      quantity: Number(quantity),
      unitPrice,
      value: total,
      createdByEmail: currentUserEmail,
      sourceOrderNumber: sourceOrder?.number,
      replacesOrderNumber: isReplacement
        ? sourceOrder?.number
        : null,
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
                ? `Replace rejected order ${sourceOrder?.number} with a new supplier.`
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
              Original order: {sourceOrder?.number}
            </p>
            <p className="mt-1 text-red-700">
              Rejected by {sourceOrder?.supplier}
            </p>
            <p className="mt-1 text-red-700">
              Reason: {sourceOrder?.rejectionReason || "No reason provided."}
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
                onChange={(e) => setSupplier(e.target.value)}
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
                onChange={(e) => setItemName(e.target.value)}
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
                  step="1"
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
                  type="text"
                  readOnly
                  value={
                    selectedSupplierProduct
                      ? currency(unitPrice)
                      : "Not available"
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                />
                <p className="mt-1 text-xs text-slate-400">
                  Price and product identifiers are retrieved from Neon.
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
                ? "This creates a new purchase order in Neon. The relationship to the rejected order is not stored in the current database schema."
                : "This purchase order will be created in Neon and sent to the selected supplier with SENT status."}
            </div>
          </div>
        )}

        <div className="mt-7 flex justify-end gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-200 px-5 py-3 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              availableSuppliers.length === 0 ||
              !selectedSupplierProduct ||
              isSubmitting
            }
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving..."
              : isReplacement
              ? "Send replacement order"
              : "Send to Supplier"}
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
            ["Created by", order.customer || "Not available"],
            ["Product", order.itemName],
            ["Quantity", order.quantity],
            ["Unit price", currency(order.unitPrice)],
            ["Total value", currency(order.value)],
            ["Tracking status", order.trackingStatus],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-sm font-semibold">
                {value ?? "Not available"}
              </p>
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
  createdOrderMap,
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
    ...new Set(comparisonData.map((item) => item.companyName).filter(Boolean)),
  ];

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

  const createdOrderIds = Object.values(createdOrderMap || {});

  const displayOrders = orders.filter(
    (order) => !createdOrderMap?.[order.number]
  );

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
          <table className="w-full min-w-[1150px] text-left text-sm">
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
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {displayOrders.map((order) => {
                const replacement = orders.find(
                  (item) => item.replacesOrderNumber === order.number
                );

                const isRejected = order.approvalStatus === "Rejected";
                const isCreatedOrder = createdOrderIds.includes(order.number);

                return (
                  <tr
                    key={order.number}
                    className="border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-5 py-5 font-bold">{order.number}</td>

                    <td className="px-5 py-5">
                      <select
                        value={selectedSuppliers[order.number] || ""}
                        onChange={(e) =>
                          handleSupplierChange(order.number, e.target.value)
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

                    <td className="px-5 py-5">
                      {isCreatedOrder ? (
                        <button
                          onClick={() => onView(order)}
                          className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-100"
                        >
                          View
                        </button>
                      ) : isRejected ? (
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

              {displayOrders.length === 0 && (
                <tr>
                  <td
                    colSpan="9"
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
          {displayOrders.length} purchase orders
        </div>
      </section>
    </div>
  );
}

// --------------------------------------------------
// SUPPLIER PORTAL
// --------------------------------------------------

function SupplierPortal({
  orders,
  setOrders,
  onView,
  comparisonData,
}) {
  const companies = [
    ...new Set(comparisonData.map((item) => item.companyName).filter(Boolean)),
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
          Demo selector. Supplier acceptance, rejection and tracking changes
          are currently stored only in frontend state. Backend endpoints are
          needed to save these actions to Neon.
        </p>
      </section>

      {pendingOrders.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <span className="text-2xl" aria-hidden="true">
            🔔
          </span>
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
        <StatCard
          title="Total orders"
          value={companyOrders.length}
          description="Assigned to this company"
        />
        <StatCard
          title="Pending responses"
          value={pendingOrders.length}
          description="Awaiting your decision"
        />
        <StatCard
          title="Accepted orders"
          value={acceptedOrders.length}
          description="Approved for fulfilment"
        />
        <StatCard
          title="Rejected orders"
          value={rejectedOrders.length}
          description="Orders not accepted"
        />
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
                  {order.date} · {order.customer || "Created by warehouse"}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <StatusBadge status={order.approvalStatus} />
                <span className="text-xs text-slate-500">
                  Tracking: <strong>{order.trackingStatus}</strong>
                </span>
              </div>
            </div>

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
                <p className="mt-1 text-sm font-semibold">
                  {currency(order.unitPrice)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total value</p>
                <p className="mt-1 text-sm font-semibold">
                  {currency(order.value)}
                </p>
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
                  onChange={(e) =>
                    updateTracking(order.number, e.target.value)
                  }
                  className="mt-2 w-full max-w-sm rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
                >
                  {trackingSteps.map((step) => (
                    <option key={step} value={step}>
                      {step}
                    </option>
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
// MAIN SUPPLIER SELECTION COMPONENT
// --------------------------------------------------

export default function SupplierSelection() {
  const { currentUser } = useAuth();

  const [comparisonData, setComparisonData] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedOrderNumber, setSelectedOrderNumber] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrderForCreation, setSelectedOrderForCreation] = useState(null);
  const [selectedSupplierForCreation, setSelectedSupplierForCreation] = useState("");
  const [isReplacementCreation, setIsReplacementCreation] = useState(false);

  const [createdOrderMap, setCreatedOrderMap] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("intellistock_created_order_map") || "{}"
      );
    } catch {
      return {};
    }
  });

  const role = currentUser?.role;

  // --------------------------------------------------
  // LOAD PURCHASE ORDERS AND ITEMS FROM NEON
  // --------------------------------------------------

  const refreshOrders = async () => {
    const purchaseOrders = await getPurchaseOrders();

    const mappedOrders = await Promise.all(
      purchaseOrders.map(async (po) => {
        let items = [];

        try {
          items = await getPurchaseOrderItems(po.poId);
        } catch (itemError) {
          console.error(
            `Could not load items for ${po.poId}:`,
            itemError
          );
        }

        const firstItem = items[0];

        const supplierName =
          po.supplier?.companyName ||
          po.supplier?.supplierName ||
          po.supplier?.name ||
          po.supplierId ||
          "Unknown supplier";

        const productName =
          firstItem?.product?.productName ||
          firstItem?.product?.name ||
          firstItem?.productName ||
          firstItem?.product?.productId ||
          firstItem?.productId ||
          "Product";

        const rawStatus = String(po.status || "").toUpperCase();

        let approvalStatus = "Pending";

        if (rawStatus === "REJECTED") {
          approvalStatus = "Rejected";
        } else if (
          ["ACCEPTED", "PARTIALLY_RECEIVED", "CLOSED"].includes(rawStatus)
        ) {
          approvalStatus = "Accepted";
        }

        let trackingStatus = "Pending";

        if (rawStatus === "CLOSED") {
          trackingStatus = "Delivered";
        } else if (rawStatus === "PARTIALLY_RECEIVED") {
          trackingStatus = "In transit";
        } else if (rawStatus === "ACCEPTED") {
          trackingStatus = "Accepted";
        }

        const itemTotal = items.reduce(
          (sum, item) => sum + Number(item.subtotal || 0),
          0
        );

        const orderTotal =
          Number(po.totalAmount) > 0
            ? Number(po.totalAmount)
            : itemTotal;

        const totalQuantity = items.reduce(
          (sum, item) => sum + Number(item.orderedQuantity || 0),
          0
        );

        return {
          id: po.poId,
          number: po.poId,
          supplier: supplierName,
          supplierId:
            po.supplier?.supplierId || po.supplierId || "",

          itemName: productName,
          quantity: totalQuantity,
          unitPrice: Number(firstItem?.unitPrice || 0),
          value: orderTotal,

          date: po.orderDate
            ? new Date(po.orderDate).toLocaleDateString()
            : "",

          expectedDelivery: po.expectedDeliveryDate || "",
          approvalStatus,
          trackingStatus,
          rejectionReason: po.rejectionReason || "",
          replacesOrderNumber: null,
          customer: po.createdBy || "Warehouse",
          rawStatus,
          items,
          originalData: po,
        };
      })
    );

    // Preserve supplier portal changes in the current session.
    setOrders((previousOrders) => {
      return mappedOrders.map((newOrder) => {
        const previousOrder = previousOrders.find(
          (oldOrder) => oldOrder.number === newOrder.number
        );

        if (
          previousOrder &&
          ["Accepted", "Rejected"].includes(previousOrder.approvalStatus) &&
          newOrder.rawStatus === "SENT"
        ) {
          return {
            ...newOrder,
            approvalStatus: previousOrder.approvalStatus,
            trackingStatus: previousOrder.trackingStatus,
            rejectionReason: previousOrder.rejectionReason,
          };
        }

        return newOrder;
      });
    });
  };

  // --------------------------------------------------
  // INITIAL DATA LOADING
  // --------------------------------------------------

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const comparisons = await getSupplierComparisons();
        setComparisonData(comparisons);

        await refreshOrders();
      } catch (err) {
        console.error("Error loading supplier selection data:", err);
        setError(
          err.message || "Unable to load supplier and purchase order data."
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const selectedOrder = orders.find(
    (order) => order.number === selectedOrderNumber
  );

  // --------------------------------------------------
  // OPEN CREATE PURCHASE ORDER MODAL
  // --------------------------------------------------

  const openCreateModal = (order, supplierName) => {
    setSelectedOrderForCreation(order);
    setSelectedSupplierForCreation(supplierName || "");
    setIsReplacementCreation(false);
    setShowCreateModal(true);
  };

  const handleCreateReplacement = (order, supplierName) => {
    setSelectedOrderForCreation(order);
    setSelectedSupplierForCreation(supplierName || "");
    setIsReplacementCreation(true);
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    if (isSubmitting) return;

    setShowCreateModal(false);
    setSelectedOrderForCreation(null);
    setSelectedSupplierForCreation("");
    setIsReplacementCreation(false);
  };

  // --------------------------------------------------
  // CREATE PURCHASE ORDER IN NEON
  // --------------------------------------------------

  const handleCreatePurchaseOrder = async (details) => {
    try {
      setIsSubmitting(true);

      const createdPurchaseOrder = await createPurchaseOrder({
        supplierId: details.supplierId,
        createdByEmail: details.createdByEmail,
        expectedDeliveryDate: null,
        items: [
          {
            productId: details.productId,
            orderedQuantity: details.quantity,
            unitPrice: details.unitPrice,
          },
        ],
      });

      if (!createdPurchaseOrder?.poId) {
        throw new Error(
          "The backend did not return a purchase order ID."
        );
      }

      // Link the source order to the newly created PO in local UI storage.
      if (selectedOrderForCreation?.number) {
        const updatedMap = {
          ...createdOrderMap,
          [selectedOrderForCreation.number]: createdPurchaseOrder.poId,
        };

        localStorage.setItem(
          "intellistock_created_order_map",
          JSON.stringify(updatedMap)
        );

        setCreatedOrderMap(updatedMap);
      }

      await refreshOrders();

      setShowCreateModal(false);
      setSelectedOrderForCreation(null);
      setSelectedSupplierForCreation("");
      setIsReplacementCreation(false);

      alert(
        `Purchase order ${createdPurchaseOrder.poId} created successfully!`
      );
    } catch (err) {
      console.error("Purchase order creation failed:", err);
      alert(err.message || "Failed to create purchase order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --------------------------------------------------
  // VIEW ORDER DETAILS
  // --------------------------------------------------

  const handleViewOrder = (order) => {
    setSelectedOrderNumber(order.number);
  };

  const handleCloseDetails = () => {
    setSelectedOrderNumber(null);
  };

  // --------------------------------------------------
  // ACCESS CONTROL AND PAGE STATES
  // --------------------------------------------------

  if (!currentUser) {
    return (
      <div className="p-6">
        Please log in to access Supplier Selection.
      </div>
    );
  }

  if (!["Warehouse Manager", "Supplier"].includes(role)) {
    return (
      <div className="p-6">
        You do not have permission to access Supplier Selection.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6">
        Loading supplier and purchase order data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (selectedOrder) {
    return (
      <OrderDetails
        order={selectedOrder}
        orders={orders}
        onBack={handleCloseDetails}
        onCreateReplacement={handleCreateReplacement}
      />
    );
  }

  // --------------------------------------------------
  // WAREHOUSE MANAGER VIEW
  // --------------------------------------------------

  if (role === "Warehouse Manager") {
    return (
      <>
        <ManagerPortal
          comparisonData={comparisonData}
          orders={orders}
          onView={handleViewOrder}
          onCreateFromOrder={openCreateModal}
          onCreateReplacement={handleCreateReplacement}
          createdOrderMap={createdOrderMap}
        />

        {showCreateModal && selectedOrderForCreation && (
          <CreateOrderModal
            sourceOrder={selectedOrderForCreation}
            preferredSupplier={selectedSupplierForCreation}
            comparisonData={comparisonData}
            currentUserEmail={currentUser.email}
            isSubmitting={isSubmitting}
            isReplacement={isReplacementCreation}
            onClose={closeCreateModal}
            onSubmit={handleCreatePurchaseOrder}
          />
        )}
      </>
    );
  }

  // --------------------------------------------------
  // SUPPLIER VIEW
  // --------------------------------------------------

  return (
    <SupplierPortal
      orders={orders}
      setOrders={setOrders}
      comparisonData={comparisonData}
      onView={handleViewOrder}
    />
  );
}
