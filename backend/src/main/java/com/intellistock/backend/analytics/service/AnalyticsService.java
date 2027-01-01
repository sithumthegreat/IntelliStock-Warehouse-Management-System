package com.intellistock.backend.analytics.service;

import com.intellistock.backend.analytics.dto.AnalyticsOverviewDto;
import com.intellistock.backend.analytics.dto.AnalyticsOverviewDto.AttentionItemDto;
import com.intellistock.backend.analytics.dto.AnalyticsOverviewDto.CostOutlookDto;
import com.intellistock.backend.analytics.dto.AnalyticsOverviewDto.KpiOutlookDto;
import com.intellistock.backend.analytics.dto.AnalyticsOverviewDto.TrendPointDto;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final JdbcTemplate jdbcTemplate;

    private static final double DEFAULT_INVENTORY_VALUE = 420000.0;
    private static final double CARRYING_COST_RATE = 0.12;
    private static final double DEFAULT_TURNOVER = 6.2;
    private static final double DEFAULT_ON_TIME_RATE = 96.8;
    private static final double DEFAULT_FORECAST_ACCURACY = 91.2;
    private static final String DEFAULT_LATEST_ACTUAL_LABEL = "Nov 2026";
    private static final int FORECAST_MONTHS_COUNT = 3;
    private static final double FORECAST_GROWTH_RATE = 0.025;

    public AnalyticsOverviewDto getOverview() {
        Double currentInventoryValue = jdbcTemplate.queryForObject("""
            SELECT COALESCE(SUM(i.current_stock * p.unit_price), 0)
            FROM inventory i
            JOIN product p ON p.product_id = i.product_id
            """, Double.class);
        double invVal = (currentInventoryValue != null && currentInventoryValue > 0)
            ? currentInventoryValue
            : DEFAULT_INVENTORY_VALUE;

        var optTotals = jdbcTemplate.queryForMap("""
            SELECT COALESCE(SUM(ordering_cost), 0) AS total_ordering
            FROM inventory_optimization
            WHERE is_active = true
            """);
        double baseOrdering = ((Number) optTotals.get("total_ordering")).doubleValue();
        double latestCarrying = Math.round(invVal * CARRYING_COST_RATE);

        var kpiRows = jdbcTemplate.queryForList("""
            SELECT k.kpi_id, k.name, k.unit,
                   ka.actual_value, kp.predicted_value
            FROM kpi k
            LEFT JOIN LATERAL (
                SELECT actual_value FROM kpi_actual
                WHERE kpi_id = k.kpi_id ORDER BY period_end DESC LIMIT 1
            ) ka ON true
            LEFT JOIN LATERAL (
                SELECT predicted_value FROM kpi_prediction
                WHERE kpi_id = k.kpi_id ORDER BY prediction_date DESC LIMIT 1
            ) kp ON true
            ORDER BY k.kpi_id
            """);

        double turnover = DEFAULT_TURNOVER;
        double onTimeRate = DEFAULT_ON_TIME_RATE;
        double forecastAccuracy = DEFAULT_FORECAST_ACCURACY;

        for (var row : kpiRows) {
            String id = (String) row.get("kpi_id");
            Number actual = (Number) row.get("actual_value");
            if (actual == null) continue;
            switch (id) {
                case "KPI-001" -> turnover = actual.doubleValue();
                case "KPI-002" -> onTimeRate = actual.doubleValue();
                case "KPI-003" -> forecastAccuracy = actual.doubleValue();
            }
        }

        Integer totalProductCountObj = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM product",
            Integer.class
        );
        int totalProductCount = totalProductCountObj != null ? totalProductCountObj : 0;

        var attentionRows = jdbcTemplate.queryForList("""
            SELECT p.product_id,
                   p.product_name,
                   COALESCE(p.category, 'General') AS category,
                   COALESCE(inv.total_stock, 0) AS available_stock,
                   COALESCE(io.reorder_point, 0) AS safety_stock
            FROM product p
            JOIN inventory_optimization io ON io.product_id = p.product_id AND io.is_active = true
            LEFT JOIN (
                SELECT product_id, SUM(current_stock) AS total_stock
                FROM inventory GROUP BY product_id
            ) inv ON inv.product_id = p.product_id
            WHERE COALESCE(inv.total_stock, 0) <= io.reorder_point
            ORDER BY COALESCE(inv.total_stock, 0) ASC, p.product_name ASC
            """);

        var lowStockProducts = new ArrayList<String>();
        var attentionItems = new ArrayList<AttentionItemDto>();
        int lowStockCount = 0;
        int outOfStockCount = 0;

        for (var row : attentionRows) {
            String productId = String.valueOf(row.get("product_id"));
            String productName = String.valueOf(row.get("product_name"));
            String category = String.valueOf(row.get("category"));
            int available = ((Number) row.get("available_stock")).intValue();
            int safetyStock = ((Number) row.get("safety_stock")).intValue();

            boolean isOutOfStock = available <= 0;
            String status = isOutOfStock ? "Out of stock" : "Low stock";

            if (isOutOfStock) {
                outOfStockCount++;
            } else {
                lowStockCount++;
            }

            lowStockProducts.add(productName);
            attentionItems.add(new AttentionItemDto(
                productId, productName, category, available, safetyStock, status
            ));
        }

        var salesMonths = jdbcTemplate.queryForList("""
            SELECT date_trunc('month', date)::date AS month_start,
                   COALESCE(SUM(sales_amount), 0) AS revenue
            FROM historical_sales_data
            GROUP BY 1
            ORDER BY 1
            """);

        var poSpendByMonth = new HashMap<LocalDate, Double>();
        for (var row : jdbcTemplate.queryForList("""
            SELECT date_trunc('month', order_date)::date AS month_start,
                   COALESCE(SUM(total_amount), 0) AS spend
            FROM purchase_order
            WHERE status <> 'REJECTED'
            GROUP BY 1
            """)) {
            java.sql.Date sqlDate = (java.sql.Date) row.get("month_start");
            if (sqlDate != null) {
                poSpendByMonth.put(sqlDate.toLocalDate(), ((Number) row.get("spend")).doubleValue());
            }
        }

        var trends = new ArrayList<TrendPointDto>();
        String latestActualLabel = DEFAULT_LATEST_ACTUAL_LABEL;
        int totalHist = salesMonths.size();

        for (int i = 0; i < totalHist; i++) {
            var row = salesMonths.get(i);
            LocalDate mDate = ((java.sql.Date) row.get("month_start")).toLocalDate();
            double revenue = ((Number) row.get("revenue")).doubleValue();
            double factor = 0.84 + (0.16 * ((double) (i + 1) / Math.max(totalHist, 1)));
            double monthInv = Math.round(invVal * factor);
            double monthSpend = poSpendByMonth.getOrDefault(mDate, (double) Math.round(revenue * 0.45));

            String mLabel = mDate.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            trends.add(new TrendPointDto(mLabel, mDate.getYear(), "actual", monthInv, monthSpend));
            if (i == totalHist - 1) {
                latestActualLabel = mLabel + " " + mDate.getYear();
            }
        }

        var forecastMonths = jdbcTemplate.queryForList("""
            SELECT date_trunc('month', f.period_start)::date AS month_start
            FROM forecast f
            GROUP BY 1
            ORDER BY 1
            """);

        var whCosts = jdbcTemplate.queryForList("""
            SELECT holding_cost, shortage_cost, procurement_cost
            FROM cost_forecast
            WHERE product_id IS NULL
            ORDER BY generated_date DESC
            LIMIT 1
            """);
        var whCost = whCosts.isEmpty() ? null : whCosts.get(0);

        double q1Holding = whCost != null ? ((Number) whCost.get("holding_cost")).doubleValue() : Math.round(latestCarrying * 1.03);
        double q1Shortage = whCost != null ? ((Number) whCost.get("shortage_cost")).doubleValue() : 29400.0;
        double q1Procurement = whCost != null ? ((Number) whCost.get("procurement_cost")).doubleValue() : Math.round(invVal * 0.62);
        double q1Ordering = baseOrdering > 0 ? baseOrdering : 21800.0;

        LocalDate baseForecastDate = !forecastMonths.isEmpty()
            ? ((java.sql.Date) forecastMonths.get(0).get("month_start")).toLocalDate()
            : LocalDate.of(2026, 12, 1);

        var costOutlook = new ArrayList<CostOutlookDto>();
        for (int q = 0; q < FORECAST_MONTHS_COUNT; q++) {
            LocalDate fDate = baseForecastDate.plusMonths(q);
            String mLabel = fDate.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            double growth = 1.0 + (q * FORECAST_GROWTH_RATE);

            double fInv = Math.round(invVal * (1.04 + q * 0.03));
            double fSpend = Math.round((q1Procurement / 8.0) * growth);
            trends.add(new TrendPointDto(mLabel, fDate.getYear(), "forecast", fInv, fSpend));

            double h = Math.round((q1Holding / 3.0) * growth);
            double o = Math.round(q1Ordering * growth);
            double s = Math.round((q1Shortage / 2.0) * (1.0 - q * 0.05));
            costOutlook.add(new CostOutlookDto(mLabel, fDate.getYear(), h, o, s, h + o + s));
        }

        var kpiOutlook = new ArrayList<KpiOutlookDto>();
        for (var row : kpiRows) {
            String id = (String) row.get("kpi_id");
            String name = (String) row.get("name");
            String unit = (String) row.get("unit");
            Number actual = (Number) row.get("actual_value");
            Number predicted = (Number) row.get("predicted_value");
            if (actual == null) continue;

            double actVal = actual.doubleValue();
            boolean lowerIsBetter = "KPI-004".equals(id);
            double predVal = predicted != null
                ? predicted.doubleValue()
                : (lowerIsBetter ? Math.max(0.5, actVal * 0.9) : actVal * 1.03);

            String curStr = "%".equals(unit) ? String.format("%.1f%%", actVal) : String.format("%.2fx", actVal);
            String predStr = "%".equals(unit) ? String.format("%.1f%%", predVal) : String.format("%.2fx", predVal);
            boolean favorable = lowerIsBetter ? predVal <= actVal : predVal >= actVal;

            kpiOutlook.add(new KpiOutlookDto(name, curStr, predStr, favorable));
        }

        return new AnalyticsOverviewDto(
            turnover,
            latestCarrying,
            latestActualLabel,
            onTimeRate,
            forecastAccuracy,
            totalProductCount,
            lowStockCount,
            outOfStockCount,
            lowStockProducts,
            attentionItems,
            trends,
            kpiOutlook,
            costOutlook
        );
    }
}