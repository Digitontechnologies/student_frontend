import {
  Award, Bell, BookOpen, Briefcase, CalendarCheck, ClipboardCheck, CreditCard, FileSpreadsheet,
  FileText, GraduationCap, Layers, LayoutDashboard, Megaphone, PieChart, Receipt, Settings,
  UserCheck, UserCog, Users, Wallet, BarChart3, type LucideIcon,
} from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon }

export const navGroups: { title: string; items: NavItem[] }[] = [
  { title: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    title: 'Training Management',
    items: [
      { to: '/students', label: 'Training Students', icon: GraduationCap },
      { to: '/training-students/all', label: 'View All Students', icon: Users },
      { to: '/training-reports', label: 'Training Reports', icon: PieChart },
    ],
  },
  {
    title: 'Placement Management',
    items: [
      { to: '/placement-students', label: 'Placement Students', icon: Briefcase },
      { to: '/placement-students/all', label: 'View All Students', icon: Users },
      { to: '/interviews', label: 'Interview Management', icon: FileSpreadsheet },
      { to: '/placement-reports', label: 'Placement Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Academics',
    items: [
      { to: '/staff', label: 'Employees', icon: UserCog },
      { to: '/courses', label: 'Courses', icon: BookOpen },
      { to: '/batches', label: 'Batches', icon: Layers },
      { to: '/student-attendance', label: 'Student Attendance', icon: CalendarCheck },
      { to: '/staff-attendance', label: 'Employee Attendance', icon: UserCheck },
      { to: '/examinations', label: 'Examinations', icon: ClipboardCheck },
      { to: '/certificates', label: 'Certificates', icon: Award },
    ],
  },
  {
    title: 'Finance',
    items: [
      { to: '/fees', label: 'Fees', icon: Wallet },
      { to: '/billing', label: 'Billing & Invoices', icon: FileText },
      { to: '/receipts', label: 'Payment Receipts', icon: Receipt },
      { to: '/expenses', label: 'Expenses', icon: CreditCard },
    ],
  },
  {
    title: 'Growth',
    items: [
      { to: '/enquiries', label: 'Enquiries & Leads', icon: Megaphone },
      { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export const allNav = navGroups.flatMap((g) => g.items)
export { Users }
