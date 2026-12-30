import type { SelectOption, StatusVariant } from '../types/common'
import type { InventoryItem, StockStatus } from '../types/inventory'

export const STOCK_STATUS_BADGE_VARIANT: Record<StockStatus, StatusVariant> = {
  'In Stock': 'success',
  'Low Stock': 'warning',
  Shortage: 'danger',
}

export const STOCK_STATUS_FILTER_OPTIONS: ReadonlyArray<
  SelectOption<'all' | StockStatus>
> = [
  { label: 'All statuses', value: 'all' },
  { label: 'Shortage', value: 'Shortage' },
  { label: 'Low Stock', value: 'Low Stock' },
  { label: 'In Stock', value: 'In Stock' },
]

/**
 * Frontend demonstration inventory dataset.
 * Featured demo scenario: MAT-1001 Business Laptop (Requested: 100, Available: 20, Shortage: 80).
 */
export const INVENTORY_ITEMS: ReadonlyArray<InventoryItem> = [
  {
    id: 'MAT-1001',
    materialName: 'Business Laptop',
    category: 'End-User Computing',
    plant: 'HQ Campus — Bengaluru',
    storageBin: 'IT-WH-A12',
    unit: 'units',
    availableQty: 20,
    requestedQty: 100,
    shortageQty: 80,
    reorderPoint: 35,
    status: 'Shortage',
    lastUpdated: '30 Dec 2026, 09:18 AM',
    description:
      '14-inch enterprise ultrabook (Intel Core Ultra 7, 32 GB RAM, 1 TB NVMe SSD, 3-year on-site warranty).',
    recentMovements: [
      {
        id: 'mv-101',
        date: '30 Dec 2026',
        type: 'Allocation',
        quantity: '-100 req',
        reference: 'PR-2026-0148',
        note: 'Reserved against Q1 onboarding and refresh request (80 shortfall).',
      },
      {
        id: 'mv-102',
        date: '22 Dec 2026',
        type: 'Inbound',
        quantity: '+12',
        reference: 'GRN-40291',
        note: 'Buffer stock received into central IT stockroom.',
      },
      {
        id: 'mv-103',
        date: '14 Dec 2026',
        type: 'Allocation',
        quantity: '-8',
        reference: 'ISS-11804',
        note: 'Issued to incoming product engineering hires.',
      },
    ],
  },
  {
    id: 'MAT-1002',
    materialName: 'Industrial Servo Motors (2.4 kW)',
    category: 'Automation Hardware',
    plant: 'Plant A — Pune',
    storageBin: 'PA-SP-B04',
    unit: 'units',
    availableQty: 6,
    requestedQty: 24,
    shortageQty: 18,
    reorderPoint: 10,
    status: 'Shortage',
    lastUpdated: '29 Dec 2026, 10:12 AM',
    description:
      'Brushless AC servo motors with integrated encoder feedback and IP65 industrial housing.',
    recentMovements: [
      {
        id: 'mv-201',
        date: '29 Dec 2026',
        type: 'Allocation',
        quantity: '-24 req',
        reference: 'PR-2026-0147',
        note: 'Line 4 assembly cell expansion requisition.',
      },
      {
        id: 'mv-202',
        date: '10 Dec 2026',
        type: 'Inbound',
        quantity: '+6',
        reference: 'GRN-40175',
        note: 'Emergency spare stock replenishment.',
      },
    ],
  },
  {
    id: 'MAT-1003',
    materialName: 'Hydraulic Valve Assemblies',
    category: 'Maintenance Parts',
    plant: 'Plant B — Chennai',
    storageBin: 'PB-MN-C09',
    unit: 'sets',
    availableQty: 28,
    requestedQty: 80,
    shortageQty: 52,
    reorderPoint: 30,
    status: 'Shortage',
    lastUpdated: '26 Dec 2026, 09:05 AM',
    description:
      'Proportional directional control valves rated 315 bar with DIN connectors and Viton seals.',
    recentMovements: [
      {
        id: 'mv-301',
        date: '26 Dec 2026',
        type: 'Allocation',
        quantity: '-80 req',
        reference: 'PR-2026-0145',
        note: 'Scheduled Q1 stamping press overhaul.',
      },
      {
        id: 'mv-302',
        date: '08 Dec 2026',
        type: 'Adjustment',
        quantity: '-2',
        reference: 'ADJ-9921',
        note: 'Cycle count adjustment after inspection.',
      },
    ],
  },
  {
    id: 'MAT-1004',
    materialName: 'Enterprise Rack Servers (2U Xeon)',
    category: 'IT Infrastructure',
    plant: 'R&D Center — Hyderabad',
    storageBin: 'RD-DC-R02',
    unit: 'units',
    availableQty: 0,
    requestedQty: 6,
    shortageQty: 6,
    reorderPoint: 4,
    status: 'Shortage',
    lastUpdated: '28 Dec 2026, 02:45 PM',
    description:
      'Dual-socket 2U rackmount servers with 256 GB ECC memory, redundant PSUs, and 25 GbE NICs.',
    recentMovements: [
      {
        id: 'mv-401',
        date: '28 Dec 2026',
        type: 'Allocation',
        quantity: '-6 req',
        reference: 'PR-2026-0146',
        note: 'Zero on-hand stock for AI benchmarking cluster.',
      },
    ],
  },
  {
    id: 'MAT-1005',
    materialName: 'Cleanroom ESD Workstations',
    category: 'Facility Equipment',
    plant: 'R&D Center — Hyderabad',
    storageBin: 'RD-FL-D03',
    unit: 'units',
    availableQty: 14,
    requestedQty: 12,
    shortageQty: 0,
    reorderPoint: 18,
    status: 'Low Stock',
    lastUpdated: '24 Dec 2026, 04:10 PM',
    description:
      'Anti-static modular aluminum workbenches with grounded wrist strap ports and LED lighting.',
    recentMovements: [
      {
        id: 'mv-501',
        date: '24 Dec 2026',
        type: 'Inbound',
        quantity: '+10',
        reference: 'GRN-40305',
        note: 'Delivered against PR-2026-0144.',
      },
    ],
  },
  {
    id: 'MAT-1006',
    materialName: 'Thermal Barcode Printers',
    category: 'Operations Hardware',
    plant: 'Distribution Hub — Mumbai',
    storageBin: 'DH-OP-E11',
    unit: 'units',
    availableQty: 18,
    requestedQty: 16,
    shortageQty: 0,
    reorderPoint: 20,
    status: 'Low Stock',
    lastUpdated: '21 Dec 2026, 05:22 PM',
    description:
      'Industrial 300 dpi thermal transfer label printers with rugged metal chassis and Ethernet.',
    recentMovements: [
      {
        id: 'mv-601',
        date: '21 Dec 2026',
        type: 'Inbound',
        quantity: '+14',
        reference: 'GRN-40270',
        note: 'Replenished dispatch lane spare pool.',
      },
    ],
  },
  {
    id: 'MAT-1007',
    materialName: 'Precision CNC Carbide Tooling',
    category: 'Production Consumables',
    plant: 'Plant A — Pune',
    storageBin: 'PA-TL-A07',
    unit: 'pcs',
    availableQty: 165,
    requestedQty: 150,
    shortageQty: 0,
    reorderPoint: 60,
    status: 'In Stock',
    lastUpdated: '20 Dec 2026, 11:30 AM',
    description:
      'Coated carbide milling inserts and end-mill sets rated for high-speed aluminum and steel machining.',
    recentMovements: [
      {
        id: 'mv-701',
        date: '19 Dec 2026',
        type: 'Inbound',
        quantity: '+150',
        reference: 'GRN-40258',
        note: 'Bulk replenishment via Apex Precision Corp.',
      },
    ],
  },
  {
    id: 'MAT-1008',
    materialName: 'Legacy Display Monitors (24")',
    category: 'Office Hardware',
    plant: 'HQ Campus — Bengaluru',
    storageBin: 'IT-WH-C05',
    unit: 'units',
    availableQty: 34,
    requestedQty: 30,
    shortageQty: 0,
    reorderPoint: 20,
    status: 'In Stock',
    lastUpdated: '16 Dec 2026, 02:30 PM',
    description:
      'Standard 1080p IPS office monitors with HDMI/VGA inputs and fixed height stand.',
    recentMovements: [
      {
        id: 'mv-801',
        date: '16 Dec 2026',
        type: 'Adjustment',
        quantity: '+4',
        reference: 'ADJ-9940',
        note: 'Surplus stock verified; prevented duplicate PR-2026-0142.',
      },
    ],
  },
]

export const INVENTORY_PLANT_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'All plants', value: 'all' },
  ...Array.from(new Set(INVENTORY_ITEMS.map((item) => item.plant))).map(
    (plant) => ({ label: plant, value: plant }),
  ),
]
