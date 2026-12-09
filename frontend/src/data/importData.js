export const REQUIRED_COLUMNS = ['date', 'product_id', 'quantity', 'price']

// Shown in the preview before a file is chosen
export const exampleRows = [
  { date: '2026-11-16', product: 'SKU-1001', quantity: 350, price: 1250 },
  { date: '2026-11-16', product: 'SKU-1002', quantity: 150, price: 950 },
  { date: '2026-11-23', product: 'SKU-1001', quantity: 353, price: 1250 },
]

export const TEMPLATE_CSV =
  'date,product_id,quantity,price\n2026-11-16,SKU-1001,350,1250\n2026-11-16,SKU-1002,150,950\n2026-11-23,SKU-1001,353,1250\n'