/**
 * Nav / page-header icons — Lucide icons.
 * Single source of truth — import from here, never redefine.
 */

import {
  Boxes,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  FolderTree,
  HandCoins,
  Target,
  Images,
  Home,
  KeyRound,
  LayoutList,
  LayoutTemplate,
  ListChecks,
  MapPin,
  Package,
  PackageCheck,
  Rocket,
  ScanBarcode,
  ScanText,
  Settings,
  SquarePlus,
  FileText,
  Truck,
  UserCircle2,
  Wallet,
  Ticket,
  Users
} from 'lucide-react'

type IC = React.FC<{ className?: string }>

export const IDashboard: IC = ({ className }) => <Home className={className} />
export const IProjects: IC = ({ className }) => <LayoutList className={className} />
export const ICustomers: IC = ({ className }) => <Users className={className} />
export const IUser: IC = ({ className }) => <UserCircle2 className={className} />
export const IOrders: IC = ({ className }) => <Package className={className} />
export const IDraftOrders: IC = ({ className }) => <ScanText className={className} />
export const IProposals: IC = ({ className }) => <FileText className={className} />
export const ITodos: IC = ({ className }) => <CheckCircle2 className={className} />
export const IOrderDesk: IC = ({ className }) => <SquarePlus className={className} />
export const IInventory: IC = ({ className }) => <Boxes className={className} />
export const IShipping: IC = ({ className }) => <Truck className={className} />
export const ISettings: IC = ({ className }) => <Settings className={className} />
export const IPickLists: IC = ({ className }) => <ClipboardList className={className} />
export const IDev: IC = ({ className }) => <Rocket className={className} />
export const IActivity: IC = ({ className }) => <ListChecks className={className} />
export const ICatalog: IC = ({ className }) => <FolderTree className={className} />
export const IStorefront: IC = ({ className }) => <LayoutTemplate className={className} />
export const IGallery: IC = ({ className }) => <Images className={className} />
export const IPortal: IC = ({ className }) => <KeyRound className={className} />
export const IReportBuilder: IC = ({ className }) => <FileSpreadsheet className={className} />
export const IMap: IC = ({ className }) => <MapPin className={className} />
export const ICalendar: IC = ({ className }) => <CalendarDays className={className} />
export const ICash: IC = ({ className }) => <Wallet className={className} />
export const IReceiving: IC = ({ className }) => <PackageCheck className={className} />
export const ISerials: IC = ({ className }) => <ScanBarcode className={className} />
export const IConsignments: IC = ({ className }) => <HandCoins className={className} />
export const ILeads: IC = ({ className }) => <Target className={className} />
export const IDelivery: IC = ({ className }) => <Truck className={className} />
export const IEbmsTasks: IC = ({ className }) => <Ticket className={className} />
