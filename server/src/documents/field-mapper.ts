const FIELD_MAP: Record<string, string> = {
  exporter: 'exporter',
  importer: 'importer',
  invoice_number: 'invoiceNumber',
  invoice_value: 'invoiceValue',
  currency: 'currency',
  goods_description: 'goodsDescription',
  hs_code: 'hsCode',
  country_of_origin: 'countryOfOrigin',
  gross_weight_kg: 'grossWeightKg',
  net_weight_kg: 'netWeightKg',
  number_of_packages: 'numberOfPackages',
  container_number: 'containerNumber',
  bill_of_lading_number: 'billOfLadingNumber',
  packaging_type: 'packagingType',
  ispm15_certified: 'ispm15Certified',
  arrival_date: 'arrivalDate',
};

export function mapDocumentFields(rawPayload: Record<string, any>): Record<string, any> {
  const parsed: Record<string, any> = {};
  for (const [snakeKey, camelKey] of Object.entries(FIELD_MAP)) {
    const value = rawPayload[snakeKey];
    if (value !== undefined && value !== null) {
      parsed[camelKey] = value;
    }
  }
  return parsed;
}
