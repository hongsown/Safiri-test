import { Shipment, ShipmentStatus } from '../../src/shipments/entities/shipment.entity';

export function buildShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: 'test-shipment-id',
    shipmentReference: 'SAF-TEST-0001',
    exporter: 'BlueRiver Manufacturing Ltd',
    importer: 'Eastland Retail Group',
    invoiceNumber: 'INV-77821',
    invoiceValue: '48250.00',
    currency: 'USD',
    goodsDescription: 'Industrial water pumps and spare impellers',
    hsCode: '8413.70',
    countryOfOrigin: 'CN',
    grossWeightKg: '12750.00',
    netWeightKg: '12100.00',
    numberOfPackages: 42,
    containerNumber: 'CSQU3054383',
    billOfLadingNumber: 'BL-SHA-7788',
    packagingType: 'wooden crates',
    ispm15Certified: true,
    arrivalDate: new Date().toISOString().slice(0, 10),
    status: ShipmentStatus.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as Shipment;
}
