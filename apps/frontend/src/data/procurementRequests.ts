import type { SelectOption } from '../types/common'
import type { ProcurementStatus } from '../types/dashboard'
import type { ProcurementRequest } from '../types/procurement'

export const DEPARTMENT_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'IT Operations', value: 'IT Operations' },
  { label: 'Manufacturing', value: 'Manufacturing' },
  { label: 'Engineering', value: 'Engineering' },
  { label: 'Supply Chain', value: 'Supply Chain' },
  { label: 'Logistics', value: 'Logistics' },
  { label: 'Plant Maintenance', value: 'Plant Maintenance' },
  { label: 'R&D Lab', value: 'R&D Lab' },
  { label: 'Finance & Admin', value: 'Finance & Admin' },
]

export const PLANT_LOCATION_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'HQ Campus — Bengaluru', value: 'HQ Campus — Bengaluru' },
  { label: 'Plant A — Pune', value: 'Plant A — Pune' },
  { label: 'Plant B — Chennai', value: 'Plant B — Chennai' },
  { label: 'Distribution Hub — Mumbai', value: 'Distribution Hub — Mumbai' },
  { label: 'R&D Center — Hyderabad', value: 'R&D Center — Hyderabad' },
]

export const REQUEST_STATUS_FILTER_OPTIONS: ReadonlyArray<
  SelectOption<'all' | ProcurementStatus>
> = [
  { label: 'All statuses', value: 'all' },
  { label: 'Pending Review', value: 'Pending Review' },
  { label: 'In Sourcing', value: 'In Sourcing' },
  { label: 'Pending Approval', value: 'Pending Approval' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Rejected', value: 'Rejected' },
]

/**
 * Initial mock dataset for Procurement Requests.
 * Note: PR-2026-0148 represents the primary demo scenario:
 * Business Laptop — Requested: 100, Available Inventory: 20, Shortage: 80.
 */
export const INITIAL_PROCUREMENT_REQUESTS: ReadonlyArray<ProcurementRequest> = [
  {
    id: 'PR-2026-0148',
    materialName: 'Business Laptop',
    materialDescription:
      '14-inch enterprise ultrabook (Intel Core Ultra 7, 32 GB RAM, 1 TB NVMe SSD, 3-year on-site warranty, Windows 11 Pro).',
    category: 'End-User Computing',
    quantity: 100,
    unit: 'units',
    department: 'IT Operations',
    plantLocation: 'HQ Campus — Bengaluru',
    requestDate: '30 Dec 2026',
    requestedBy: 'Alex Morgan',
    businessJustification:
      'Required for Q1 2027 engineering onboarding cohort (65 hires) and lifecycle replacement of 35 out-of-warranty laptops reaching end of support.',
    status: 'In Sourcing',
    inventory: {
      requested: 100,
      available: 20,
      shortage: 80,
    },
    timeline: [
      {
        id: 't-148-1',
        stage: 'Request submitted',
        title: 'Requisition submitted for 100 Business Laptops',
        description:
          'IT Operations raised PR-2026-0148 for HQ Campus — Bengaluru.',
        actor: 'Alex Morgan · IT Operations',
        timestamp: '30 Dec, 09:10 AM',
        referenceId: 'PR-2026-0148',
        status: 'completed',
      },
      {
        id: 't-148-2',
        stage: 'Inventory checked',
        title: 'Shortage of 80 units detected',
        description:
          '20 units available in central IT stockroom; net procurement requirement is 80 units.',
        actor: 'System · Inventory Check',
        timestamp: '30 Dec, 09:18 AM',
        status: 'completed',
      },
      {
        id: 't-148-3',
        stage: 'Supplier selected',
        title: 'Evaluating vendor quotes for 80-unit shortage',
        description:
          'Shortlisting authorized enterprise OEM distributors on pricing and SLA.',
        actor: 'Procurement Sourcing Team',
        timestamp: 'In progress',
        status: 'current',
      },
      {
        id: 't-148-4',
        stage: 'Finance approved',
        title: 'Awaiting cost center sign-off',
        description: 'Pending budget verification under CC-1104.',
        actor: 'Finance Approver',
        timestamp: 'Pending',
        status: 'upcoming',
      },
      {
        id: 't-148-5',
        stage: 'Management approved',
        title: 'Awaiting leadership authorization',
        description: 'Required for hardware spend exceeding threshold.',
        actor: 'IT Director',
        timestamp: 'Pending',
        status: 'upcoming',
      },
      {
        id: 't-148-6',
        stage: 'Purchase requisition created',
        title: 'SAP posting queued after approvals',
        description: 'Will generate SAP purchase requisition reference.',
        actor: 'System · SAP Connector',
        timestamp: 'Pending',
        status: 'upcoming',
      },
    ],
  },
  {
    id: 'PR-2026-0147',
    materialName: 'Industrial Servo Motors (2.4 kW)',
    materialDescription:
      'High-torque brushless AC servo motors with integrated encoder feedback and IP65 housing for automated assembly line.',
    category: 'Automation Hardware',
    quantity: 24,
    unit: 'units',
    department: 'Manufacturing',
    plantLocation: 'Plant A — Pune',
    requestDate: '29 Dec 2026',
    requestedBy: 'Priya Nair',
    businessJustification:
      'Planned capacity expansion for Line 4 assembly cell and preventive replacement of aging motor units to prevent unscheduled downtime.',
    status: 'Pending Approval',
    inventory: {
      requested: 24,
      available: 6,
      shortage: 18,
    },
    timeline: [
      {
        id: 't-147-1',
        stage: 'Request submitted',
        title: 'Manufacturing raised servo motor requisition',
        description: '24 units requested for Plant A — Pune.',
        actor: 'Priya Nair · Manufacturing',
        timestamp: '29 Dec, 10:05 AM',
        referenceId: 'PR-2026-0147',
        status: 'completed',
      },
      {
        id: 't-147-2',
        stage: 'Inventory checked',
        title: 'Partial stock available',
        description: '6 units in Plant A spare parts crib; shortage of 18 units.',
        actor: 'System · Inventory Check',
        timestamp: '29 Dec, 10:12 AM',
        status: 'completed',
      },
      {
        id: 't-147-3',
        stage: 'Supplier selected',
        title: 'Vendor quote finalized',
        description: 'Kinetix Motion Systems selected with 10-day lead time.',
        actor: 'Alex Morgan · Procurement',
        timestamp: '29 Dec, 03:20 PM',
        status: 'completed',
      },
      {
        id: 't-147-4',
        stage: 'Finance approved',
        title: 'Awaiting Finance clearance',
        description: 'Budget review queued under cost center CC-4208.',
        actor: 'Daniel Cho · Finance',
        timestamp: 'In progress',
        status: 'current',
      },
      {
        id: 't-147-5',
        stage: 'Management approved',
        title: 'Pending VP Operations approval',
        description: 'Auto-routed after Finance sign-off.',
        actor: 'Sarah Jenkins · VP Ops',
        timestamp: 'Pending',
        status: 'upcoming',
      },
    ],
  },
  {
    id: 'PR-2026-0146',
    materialName: 'Enterprise Rack Servers (2U Xeon)',
    materialDescription:
      'Dual-socket 2U rackmount servers with 256 GB ECC memory, redundant PSUs, and dual 25 GbE network adapters.',
    category: 'IT Infrastructure',
    quantity: 6,
    unit: 'units',
    department: 'Engineering',
    plantLocation: 'R&D Center — Hyderabad',
    requestDate: '28 Dec 2026',
    requestedBy: 'Rohan Mehta',
    businessJustification:
      'Dedicated compute cluster needed for internal AI model benchmarking, ERP integration sandbox, and load testing workloads.',
    status: 'Pending Review',
    inventory: {
      requested: 6,
      available: 0,
      shortage: 6,
    },
    timeline: [
      {
        id: 't-146-1',
        stage: 'Request submitted',
        title: 'Server cluster requisition created',
        description: '6 units requested for R&D Center — Hyderabad.',
        actor: 'Rohan Mehta · Engineering',
        timestamp: '28 Dec, 02:40 PM',
        referenceId: 'PR-2026-0146',
        status: 'completed',
      },
      {
        id: 't-146-2',
        stage: 'Inventory checked',
        title: 'Initial policy & stock verification queued',
        description: 'Awaiting procurement analyst review.',
        actor: 'System · Review Queue',
        timestamp: 'In progress',
        status: 'current',
      },
    ],
  },
  {
    id: 'PR-2026-0145',
    materialName: 'Hydraulic Valve Assemblies',
    materialDescription:
      'Proportional directional control valves rated 315 bar with DIN connectors and Viton seals for heavy presses.',
    category: 'Maintenance Parts',
    quantity: 80,
    unit: 'sets',
    department: 'Plant Maintenance',
    plantLocation: 'Plant B — Chennai',
    requestDate: '26 Dec 2026',
    requestedBy: 'Karthik Subramanian',
    businessJustification:
      'Annual Q1 scheduled overhaul of stamping presses requires complete hydraulic valve replacement across 12 machines.',
    status: 'In Sourcing',
    inventory: {
      requested: 80,
      available: 28,
      shortage: 52,
    },
    timeline: [
      {
        id: 't-145-1',
        stage: 'Request submitted',
        title: 'Maintenance team raised valve request',
        description: '80 sets needed ahead of January maintenance window.',
        actor: 'Karthik Subramanian · Plant Maintenance',
        timestamp: '26 Dec, 08:30 AM',
        referenceId: 'PR-2026-0145',
        status: 'completed',
      },
      {
        id: 't-145-2',
        stage: 'Inventory checked',
        title: 'Shortage of 52 sets confirmed',
        description: '28 sets available in Plant B storeroom.',
        actor: 'System · Inventory Check',
        timestamp: '26 Dec, 09:05 AM',
        status: 'completed',
      },
      {
        id: 't-145-3',
        stage: 'Supplier selected',
        title: 'RFQ sent to 3 qualified suppliers',
        description: 'Awaiting commercial bids by 02 Jan 2027.',
        actor: 'Alex Morgan · Procurement',
        timestamp: 'In progress',
        status: 'current',
      },
    ],
  },
  {
    id: 'PR-2026-0144',
    materialName: 'Cleanroom ESD Workstations',
    materialDescription:
      'Anti-static modular aluminum workbench stations with grounded wrist strap ports, overhead LED lighting, and shelving.',
    category: 'Facility Equipment',
    quantity: 12,
    unit: 'units',
    department: 'R&D Lab',
    plantLocation: 'R&D Center — Hyderabad',
    requestDate: '23 Dec 2026',
    requestedBy: 'Meera Kulkarni',
    businessJustification:
      'Expansion of electronics prototyping bay to support new hardware diagnostics team.',
    status: 'Completed',
    inventory: {
      requested: 12,
      available: 2,
      shortage: 10,
    },
    timeline: [
      {
        id: 't-144-1',
        stage: 'Request submitted',
        title: 'Workstation requisition submitted',
        description: '12 units requested for R&D Lab expansion.',
        actor: 'Meera Kulkarni · R&D Lab',
        timestamp: '23 Dec, 11:00 AM',
        referenceId: 'PR-2026-0144',
        status: 'completed',
      },
      {
        id: 't-144-2',
        stage: 'Inventory checked',
        title: 'Net shortage of 10 units confirmed',
        description: '2 units reallocated from surplus storage.',
        actor: 'System · Inventory Check',
        timestamp: '23 Dec, 11:25 AM',
        status: 'completed',
      },
      {
        id: 't-144-3',
        stage: 'Supplier selected',
        title: 'Apex Lab Solutions selected',
        description: 'Best total landed cost with ISO-compliant ESD certification.',
        actor: 'Alex Morgan · Procurement',
        timestamp: '23 Dec, 03:45 PM',
        status: 'completed',
      },
      {
        id: 't-144-4',
        stage: 'Finance approved',
        title: 'Budget approved',
        description: 'Cleared under CC-5012.',
        actor: 'Daniel Cho · Finance',
        timestamp: '24 Dec, 10:10 AM',
        status: 'completed',
      },
      {
        id: 't-144-5',
        stage: 'Management approved',
        title: 'Final approval granted',
        description: 'Approved with standard net-30 terms.',
        actor: 'Sarah Jenkins · VP Ops',
        timestamp: '24 Dec, 01:05 PM',
        status: 'completed',
      },
      {
        id: 't-144-6',
        stage: 'Purchase requisition created',
        title: 'SAP requisition issued',
        description: 'Synced successfully with ERP ledger.',
        actor: 'System · SAP Connector',
        timestamp: '24 Dec, 01:12 PM',
        referenceId: 'SAP-REQ-88401',
        status: 'completed',
      },
    ],
  },
  {
    id: 'PR-2026-0143',
    materialName: 'Thermal Barcode Printers',
    materialDescription:
      'Industrial 300 dpi thermal transfer label printers with Ethernet, USB, and rugged metal chassis.',
    category: 'Operations Hardware',
    quantity: 18,
    unit: 'units',
    department: 'Logistics',
    plantLocation: 'Distribution Hub — Mumbai',
    requestDate: '20 Dec 2026',
    requestedBy: 'Ankit Verma',
    businessJustification:
      'Upgrade outbound dispatch lanes to reduce scanning errors and accelerate pallet labeling throughput.',
    status: 'Completed',
    inventory: {
      requested: 18,
      available: 4,
      shortage: 14,
    },
    timeline: [
      {
        id: 't-143-1',
        stage: 'Request submitted',
        title: 'Barcode printer request submitted',
        description: '18 units requested for Mumbai Distribution Hub.',
        actor: 'Ankit Verma · Logistics',
        timestamp: '20 Dec, 09:50 AM',
        referenceId: 'PR-2026-0143',
        status: 'completed',
      },
      {
        id: 't-143-2',
        stage: 'Purchase requisition created',
        title: 'SAP requisition posted',
        description: 'Approved and issued for vendor fulfillment.',
        actor: 'System · SAP Connector',
        timestamp: '21 Dec, 04:15 PM',
        referenceId: 'SAP-REQ-88388',
        status: 'completed',
      },
    ],
  },
  {
    id: 'PR-2026-0142',
    materialName: 'Legacy Display Monitors (24")',
    materialDescription:
      'Standard 1080p IPS office monitors with HDMI/VGA inputs and fixed height stand.',
    category: 'Office Hardware',
    quantity: 30,
    unit: 'units',
    department: 'Finance & Admin',
    plantLocation: 'HQ Campus — Bengaluru',
    requestDate: '16 Dec 2026',
    requestedBy: 'Neha Sharma',
    businessJustification:
      'General replacement of older desktop monitors in administrative floor wing.',
    status: 'Rejected',
    inventory: {
      requested: 30,
      available: 34,
      shortage: 0,
    },
    timeline: [
      {
        id: 't-142-1',
        stage: 'Request submitted',
        title: 'Monitor replacement request created',
        description: '30 units requested for Finance & Admin.',
        actor: 'Neha Sharma · Finance & Admin',
        timestamp: '16 Dec, 11:15 AM',
        referenceId: 'PR-2026-0142',
        status: 'completed',
      },
      {
        id: 't-142-2',
        stage: 'Inventory checked',
        title: 'Sufficient stock already available',
        description:
          '34 compatible monitors found in HQ surplus stock. Request closed to prevent duplicate spend.',
        actor: 'System · Policy Check',
        timestamp: '16 Dec, 02:30 PM',
        status: 'completed',
      },
    ],
  },
]

export function generateNextRequestId(
  requests: ReadonlyArray<ProcurementRequest>,
): string {
  const maxNumber = requests.reduce((max, req) => {
    const match = req.id.match(/(\d+)$/)
    const num = match ? Number.parseInt(match[1], 10) : 0
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, 148)

  return `PR-2026-${String(maxNumber + 1).padStart(4, '0')}`
}
