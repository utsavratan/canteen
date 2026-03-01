import jsPDF from 'jspdf';
import type { CartItem, PaymentMethod } from '@/types/canteen';

interface BillData {
  tokenNumber: number;
  items: CartItem[];
  total: number;
  paymentMethod: PaymentMethod;
  customerName: string;
  specialRequirements?: string;
  orderId: string;
  orderDate?: string;
  transactionId?: string;
  rawItems?: { item_name: string; quantity: number; price: number }[];
}

export async function generateBillPDF(data: BillData) {
  const doc = new jsPDF({ unit: 'mm', format: [80, 220] });
  const w = 80;
  let y = 10;

  // Header with branding
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('CanteenFlow', w / 2, y, { align: 'center' });
  y += 5;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('Smart Canteen Management', w / 2, y, { align: 'center' });
  y += 3;
  doc.text('www.canteenflow.com', w / 2, y, { align: 'center' });
  y += 5;

  // Dashed line
  doc.setLineDashPattern([1, 1], 0);
  doc.setDrawColor(150, 150, 150);
  doc.line(4, y, w - 4, y);
  y += 5;

  // Token Number - large
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('TOKEN #' + data.tokenNumber, w / 2, y, { align: 'center' });
  y += 6;

  // Date & Customer
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const date = data.orderDate ? new Date(data.orderDate) : new Date();
  doc.text('Date: ' + date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }), 6, y);
  y += 4;
  doc.text('Customer: ' + data.customerName, 6, y);
  y += 4;
  doc.text('Order ID: ' + data.orderId.slice(0, 8).toUpperCase(), 6, y);
  y += 5;

  // Dashed line
  doc.line(4, y, w - 4, y);
  y += 4;

  // Items header
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('ITEM', 6, y);
  doc.text('QTY', 46, y, { align: 'center' });
  doc.text('AMOUNT', w - 6, y, { align: 'right' });
  y += 3;
  doc.setLineDashPattern([], 0);
  doc.setDrawColor(100, 100, 100);
  doc.line(4, y, w - 4, y);
  y += 4;

  // Items
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const billItems = data.rawItems || data.items.map(ci => ({
    item_name: ci.item.name,
    quantity: ci.quantity,
    price: ci.item.price,
  }));

  let subtotal = 0;
  for (const item of billItems) {
    const amount = item.price * item.quantity;
    subtotal += amount;
    const name = item.item_name.length > 20 ? item.item_name.slice(0, 20) + '..' : item.item_name;
    doc.text(name, 6, y);
    doc.text(String(item.quantity), 46, y, { align: 'center' });
    doc.text('Rs.' + amount.toFixed(2), w - 6, y, { align: 'right' });
    y += 4;
  }

  y += 1;
  doc.setLineDashPattern([1, 1], 0);
  doc.setDrawColor(150, 150, 150);
  doc.line(4, y, w - 4, y);
  y += 5;

  // Subtotal
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', 6, y);
  doc.text('Rs.' + subtotal.toFixed(2), w - 6, y, { align: 'right' });
  y += 5;

  // Total
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL:', 6, y);
  doc.text('Rs.' + Number(data.total).toFixed(2), w - 6, y, { align: 'right' });
  y += 6;

  // Payment info
  doc.setLineDashPattern([], 0);
  doc.line(4, y, w - 4, y);
  y += 4;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Payment: ' + data.paymentMethod.toUpperCase(), 6, y);
  y += 4;

  if (data.transactionId) {
    doc.text('Txn ID: ' + data.transactionId, 6, y);
    y += 4;
  }

  doc.setFont('helvetica', 'bold');
  doc.text('Status: PAID', 6, y);
  y += 5;

  // Special requirements
  if (data.specialRequirements) {
    doc.setLineDashPattern([1, 1], 0);
    doc.setDrawColor(150, 150, 150);
    doc.line(4, y, w - 4, y);
    y += 4;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('SPECIAL NOTES:', 6, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const lines = doc.splitTextToSize(data.specialRequirements, w - 12);
    doc.text(lines, 6, y);
    y += lines.length * 3.5 + 2;
  }

  // Footer
  y += 3;
  doc.setLineDashPattern([1, 1], 0);
  doc.line(4, y, w - 4, y);
  y += 5;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Thank you for your order!', w / 2, y, { align: 'center' });
  y += 4;
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text('Visit again - CanteenFlow', w / 2, y, { align: 'center' });
  y += 3;
  doc.text('Powered by CanteenFlow Technology', w / 2, y, { align: 'center' });

  doc.save(`CanteenFlow-Bill-${data.tokenNumber}.pdf`);
}
