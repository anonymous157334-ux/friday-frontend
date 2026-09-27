export type TaskStatus = 'Running' | 'Queued' | 'Completed' | 'Failed'
export type ActivityType = 'Tasks' | 'Tools' | 'System' | 'Approvals'

export const overview = [
  { label: 'Active tasks', value: '03', detail: '+1 from yesterday', tone: 'blue' },
  { label: 'Completed', value: '18', detail: 'This week', tone: 'green' },
  { label: 'Failed', value: '01', detail: 'Needs attention', tone: 'red' },
  { label: 'Pending approval', value: '02', detail: 'Awaiting you', tone: 'amber' },
] as const

export const tasks = [
  { id: 'task-1', name: 'Research businesses with outdated websites', status: 'Running' as TaskStatus, progress: 42, step: 'Auditing candidate websites', created: 'Today, 10:36 AM', last: '2 min ago', duration: '14m 28s' },
  { id: 'task-2', name: 'Prepare weekly market research', status: 'Queued' as TaskStatus, progress: 0, step: 'Waiting to start', created: 'Today, 10:21 AM', last: '18 min ago', duration: '—' },
  { id: 'task-3', name: 'Summarize Q3 product feedback', status: 'Completed' as TaskStatus, progress: 100, step: 'Finished successfully', created: 'Yesterday, 4:12 PM', last: 'Yesterday, 4:28 PM', duration: '16m 02s' },
  { id: 'task-4', name: 'Monitor competitor pricing changes', status: 'Failed' as TaskStatus, progress: 68, step: 'Source rate limit reached', created: 'Yesterday, 2:40 PM', last: 'Yesterday, 2:53 PM', duration: '13m 11s' },
]

export const activities = [
  { time: '10:51 AM', title: 'Approval requested', detail: 'FRIDAY wants permission to send an email.', type: 'Approvals' as ActivityType, icon: 'shield' },
  { time: '10:46 AM', title: 'Task progress updated', detail: 'Research businesses with outdated websites reached 42%.', type: 'Tasks' as ActivityType, icon: 'activity' },
  { time: '10:44 AM', title: 'search_web tool executed', detail: 'Searched for local businesses in the Northeast.', type: 'Tools' as ActivityType, icon: 'search' },
  { time: '10:42 AM', title: 'Gemini generated a plan', detail: '6-step execution plan created for a new task.', type: 'System' as ActivityType, icon: 'sparkles' },
  { time: '9:18 AM', title: 'Task created', detail: 'Prepare weekly market research was added to the queue.', type: 'Tasks' as ActivityType, icon: 'plus' },
]

export const planSteps = [
  { label: 'Define target businesses', state: 'Completed' },
  { label: 'Search for candidates', state: 'Completed' },
  { label: 'Audit websites', state: 'Running' },
  { label: 'Shortlist candidates', state: 'Pending' },
  { label: 'Find public contact information', state: 'Pending' },
  { label: 'Prepare personalized outreach', state: 'Pending' },
]

export const tools = [
  { name: 'Search Web', description: 'Search the internet for information.', permission: 'Observe', status: 'Available', icon: 'search' },
  { name: 'Open URL', description: 'Open and inspect a web page.', permission: 'Observe', status: 'Available', icon: 'external' },
  { name: 'Read File', description: 'Read files from connected devices.', permission: 'Prepare', status: 'Available', icon: 'file' },
  { name: 'Write File', description: 'Create or update files with approval.', permission: 'Approve', status: 'Available', icon: 'edit' },
  { name: 'Open Application', description: 'Launch an application on a device.', permission: 'Approve', status: 'Available', icon: 'app' },
  { name: 'Run Command', description: 'Execute a command on a connected device.', permission: 'Execute', status: 'Restricted', icon: 'terminal' },
]

export const devices = [
  { name: 'Windows PC', os: 'Windows 11 Pro', state: 'Online', lastSeen: 'Just now', capabilities: ['Browser automation', 'File system', 'Applications'] },
  { name: 'Phone', os: 'iOS 18', state: 'Offline', lastSeen: '12 minutes ago', capabilities: ['Notifications', 'Calendar', 'Location'] },
]

export const approvals = [
  { action: 'Send an email', recipient: 'hello@northstarstudio.co', reason: 'Share a personalized website audit and introduction.', created: 'Today, 10:51 AM', risk: 'Medium' },
  { action: 'Run a command', recipient: 'Windows PC', reason: 'Install a required browser dependency for the research task.', created: 'Today, 9:24 AM', risk: 'High' },
]

export const getTask = (id = 'task-1') => tasks.find((task) => task.id === id) ?? tasks[0]
export const getActivities = () => activities
export const getTools = () => tools
export const getDevices = () => devices
export const getApprovals = () => approvals

export const navItems = [
  { label: 'Dashboard', icon: 'grid' },
  { label: 'Tasks', icon: 'check' },
  { label: 'Activity', icon: 'pulse' },
  { label: 'Tools', icon: 'wrench' },
  { label: 'Devices', icon: 'monitor' },
  { label: 'Approvals', icon: 'shield' },
  { label: 'Settings', icon: 'settings' },
] as const

export const statusStyles = {
  Running: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
  Queued: 'text-slate-300 bg-white/[0.05] border-white/10',
  Completed: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
  Failed: 'text-rose-300 bg-rose-400/10 border-rose-400/20',
} as const

export const permissionLevels = ['Observe', 'Prepare', 'Approve', 'Execute', 'Autonomous']
