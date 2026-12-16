export type TaskStatus = 'Running' | 'Queued' | 'Completed' | 'Failed'
export type ActivityType = 'Tasks' | 'Tools' | 'System' | 'Approvals'

export const overview = [
  { label: 'Active tasks', value: '03', detail: '+1 from yesterday', tone: 'blue' },
  { label: 'Completed', value: '18', detail: 'This week', tone: 'green' },
  { label: 'Failed', value: '01', detail: 'Needs attention', tone: 'red' },
  { label: 'Pending approval', value: '02', detail: 'Awaiting you', tone: 'amber' },
] as const

export const tasks = [
  { id: 'task-1', name: 'Research businesses with outdated websites', status: 'Running' as TaskStatus, progress: 62, step: 'Analyzing candidate websites', created: 'Today, 10:36 AM', started: '10:36 AM', last: '2 min ago', duration: '2m 41s', steps: 8, tools: ['search_web', 'browse_page'] },
  { id: 'task-2', name: 'Prepare weekly market research', status: 'Queued' as TaskStatus, progress: 0, step: 'Waiting to start', created: 'Today, 10:21 AM', started: '—', last: '18 min ago', duration: '—', steps: 6, tools: ['search_web'] },
  { id: 'task-3', name: 'Summarize Q3 product feedback', status: 'Completed' as TaskStatus, progress: 100, step: 'Finished successfully', created: 'Yesterday, 4:12 PM', started: '4:12 PM', last: 'Yesterday, 4:28 PM', duration: '16m 02s', steps: 5, tools: ['read_file', 'summarize'] },
  { id: 'task-4', name: 'Monitor competitor pricing changes', status: 'Failed' as TaskStatus, progress: 68, step: 'Source rate limit reached', created: 'Yesterday, 2:40 PM', started: '2:40 PM', last: 'Yesterday, 2:53 PM', duration: '13m 11s', steps: 7, tools: ['search_web'] },
]

export const activities = [
  { time: '10:51:22', title: 'APPROVAL REQUESTED', detail: 'Send website redesign outreach to hello@northstarstudio.co.', type: 'Approvals' as ActivityType, icon: 'shield', task: 'Research businesses' },
  { time: '10:46:08', title: 'PAGE ANALYZED', detail: 'northstarstudio.co scored 38/100 for mobile readiness.', type: 'Tools' as ActivityType, icon: 'activity', task: 'Research businesses' },
  { time: '10:44:12', title: 'TOOL EXECUTED', detail: 'browse_page inspected 12 candidate websites.', type: 'Tools' as ActivityType, icon: 'search', task: 'Research businesses' },
  { time: '10:42:03', title: 'PLAN GENERATED', detail: '8-step execution plan created for the research task.', type: 'System' as ActivityType, icon: 'sparkles', task: 'Research businesses' },
  { time: '10:36:14', title: 'TASK CREATED', detail: 'Research businesses with outdated websites entered the queue.', type: 'Tasks' as ActivityType, icon: 'plus', task: 'Research businesses' },
]

export const planSteps = [
  { label: 'Define target businesses', state: 'Completed' },
  { label: 'Search for candidates', state: 'Completed' },
  { label: 'Analyze candidate websites', state: 'Running' },
  { label: 'Shortlist candidates', state: 'Pending' },
  { label: 'Find public contact information', state: 'Pending' },
  { label: 'Prepare personalized outreach', state: 'Pending' },
]

export const taskTimeline = [
  ['10:36:14', 'TASK CREATED', 'Goal accepted by FRIDAY'],
  ['10:36:15', 'PLAN GENERATED', '8 execution steps planned'],
  ['10:36:17', 'TOOL SELECTED', 'search_web'],
  ['10:38:41', 'SEARCH COMPLETED', '42 candidate businesses found'],
  ['10:44:12', 'TOOL SELECTED', 'browse_page'],
  ['10:46:08', 'WEBSITE ANALYZED', '12 pages scored for quality signals'],
  ['10:51:22', 'APPROVAL REQUESTED', 'Outreach email requires your approval'],
] as const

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
  { action: 'Send website redesign outreach email', recipient: 'hello@northstarstudio.co', reason: 'Initial business outreach with a personalized website audit.', created: 'Today, 10:51 AM', risk: 'Medium' },
  { action: 'Run a command', recipient: 'Windows PC', reason: 'Install a required browser dependency for the research task.', created: 'Today, 9:24 AM', risk: 'High' },
]

export const memories = [
  { category: 'Preferences', key: 'communication.tone', value: 'Concise and direct', confidence: 'High', source: 'User instruction', created: 'Sep 21, 2026', updated: 'Sep 21, 2026' },
  { category: 'Facts', key: 'user.name', value: 'Arnav', confidence: 'High', source: 'Profile', created: 'Sep 18, 2026', updated: 'Sep 18, 2026' },
  { category: 'Decisions', key: 'research.approval_policy', value: 'Ask before external communication', confidence: 'High', source: 'Workspace policy', created: 'Sep 20, 2026', updated: 'Sep 22, 2026' },
  { category: 'Project Context', key: 'friday.backend', value: 'Python service integration is pending', confidence: 'Medium', source: 'Project note', created: 'Sep 25, 2026', updated: 'Sep 25, 2026' },
]

export const getTask = (id = 'task-1') => tasks.find((task) => task.id === id) ?? tasks[0]
export const navItems = [
  { label: 'Dashboard', icon: 'grid' }, { label: 'Tasks', icon: 'check' }, { label: 'Activity', icon: 'pulse' }, { label: 'Tools', icon: 'wrench' }, { label: 'Devices', icon: 'monitor' }, { label: 'Systems', icon: 'pulse' }, { label: 'Approvals', icon: 'shield' }, { label: 'Memory', icon: 'brain' }, { label: 'Settings', icon: 'settings' },
] as const
export const statusStyles = { Running: 'text-sky-300 bg-sky-400/10 border-sky-400/20', Queued: 'text-slate-300 bg-white/[0.05] border-white/10', Completed: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20', Failed: 'text-rose-300 bg-rose-400/10 border-rose-400/20' } as const
export const permissionLevels = ['Observe', 'Prepare', 'Approve', 'Execute', 'Autonomous']
export const systemStatus = [{ label: 'Tasks', value: '03 running' }, { label: 'Tools', value: '06 registered' }, { label: 'Memory', value: '04 records' }, { label: 'Devices', value: '01 online' }, { label: 'Approvals', value: '02 pending' }]
export const getActivities = () => activities
export const getTools = () => tools
export const getDevices = () => devices
export const getApprovals = () => approvals
export const getMemories = () => memories
export const commandSuggestions = ['Find businesses with outdated websites', 'What tasks are currently running?', 'Show me what you did last night', 'Stop the current task']
