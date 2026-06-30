export type ActionPermission = 'allow' | 'ask' | 'remove'

export interface ConnectorAction {
  id: string
  name: string
  description: string
  defaultPermission: ActionPermission
}

export interface ConnectorDefinition {
  id: string
  name: string
  description: string
  longDescription: string
  /** Pipedream app slug — used for OAuth connect */
  pipedreamApp?: string
  brandColor: string
  brandLabel: string
  actions: ConnectorAction[]
}

export const CONNECTOR_CATALOG: ConnectorDefinition[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Search inboxes, draft replies, and manage Gmail messages.',
    longDescription: 'Search inboxes, draft replies, and manage Gmail messages.',
    pipedreamApp: 'gmail',
    brandColor: '#EA4335',
    brandLabel: 'M',
    actions: [
      { id: 'send_email', name: 'Send Email', description: 'Send a new email message', defaultPermission: 'ask' },
      { id: 'update_signature', name: 'Update Signature', description: 'Update the Gmail signature', defaultPermission: 'ask' },
      { id: 'modify_labels', name: 'Modify Labels', description: 'Add or remove labels on messages', defaultPermission: 'ask' },
      { id: 'list_labels', name: 'List Labels', description: 'List all Gmail labels', defaultPermission: 'allow' },
      { id: 'find_email', name: 'Find Email', description: 'Search and retrieve email threads', defaultPermission: 'allow' },
      { id: 'download_attachment', name: 'Download Attachment', description: 'Download attachments from messages', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'google_drive',
    name: 'Google Drive',
    description: 'Upload, download, and manage files in Google Drive.',
    longDescription: 'Upload, download, and manage files in Google Drive.',
    pipedreamApp: 'google_drive',
    brandColor: '#4285F4',
    brandLabel: 'D',
    actions: [
      { id: 'upload_file', name: 'Upload File', description: 'Upload a file to Drive', defaultPermission: 'ask' },
      { id: 'download_file', name: 'Download File', description: 'Download a file from Drive', defaultPermission: 'allow' },
      { id: 'list_files', name: 'List Files', description: 'List files in a folder', defaultPermission: 'allow' },
      { id: 'share_file', name: 'Share File', description: 'Share a file with collaborators', defaultPermission: 'ask' },
      { id: 'create_folder', name: 'Create Folder', description: 'Create a new folder', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'google_slides',
    name: 'Google Slides',
    description: 'Create and edit presentations with shareable links.',
    longDescription: 'Create Google Slides decks, update slide content, and get a presentation ID + open link saved to Documents.',
    pipedreamApp: 'google_slides',
    brandColor: '#F4B400',
    brandLabel: 'S',
    actions: [
      { id: 'create_presentation', name: 'Create Presentation', description: 'Create a new slide deck', defaultPermission: 'ask' },
      { id: 'replace_text', name: 'Replace Text', description: 'Find and replace text across slides', defaultPermission: 'ask' },
      { id: 'insert_text', name: 'Insert Text', description: 'Add text to a slide', defaultPermission: 'ask' },
      { id: 'append_slide', name: 'Append Slide', description: 'Add a new slide', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'microsoft_excel',
    name: 'Microsoft 365 Excel',
    description: 'Read and update Excel workbooks in OneDrive.',
    longDescription: 'Read and update Excel workbooks stored in Microsoft 365.',
    brandColor: '#217346',
    brandLabel: 'X',
    actions: [
      { id: 'read_sheet', name: 'Read Sheet', description: 'Read cells from a worksheet', defaultPermission: 'allow' },
      { id: 'update_cells', name: 'Update Cells', description: 'Write values to cells', defaultPermission: 'ask' },
      { id: 'create_workbook', name: 'Create Workbook', description: 'Create a new workbook', defaultPermission: 'ask' },
      { id: 'list_workbooks', name: 'List Workbooks', description: 'List available workbooks', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Send messages, manage channels, and search conversations.',
    longDescription: 'Send messages, manage channels, and search conversations.',
    pipedreamApp: 'slack',
    brandColor: '#4A154B',
    brandLabel: 'S',
    actions: [
      { id: 'send_message', name: 'Send Message', description: 'Post a message to a channel', defaultPermission: 'ask' },
      { id: 'list_channels', name: 'List Channels', description: 'List workspace channels', defaultPermission: 'allow' },
      { id: 'find_user', name: 'Find User', description: 'Look up a Slack user', defaultPermission: 'allow' },
      { id: 'create_channel', name: 'Create Channel', description: 'Create a new channel', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    description: 'Manage contacts, deals, and CRM records.',
    longDescription: 'Manage contacts, deals, and CRM records in HubSpot.',
    pipedreamApp: 'hubspot',
    brandColor: '#FF7A59',
    brandLabel: 'H',
    actions: [
      { id: 'create_contact', name: 'Create Contact', description: 'Create a new CRM contact', defaultPermission: 'ask' },
      { id: 'update_deal', name: 'Update Deal', description: 'Update deal stage or amount', defaultPermission: 'ask' },
      { id: 'search_contacts', name: 'Search Contacts', description: 'Search contacts by query', defaultPermission: 'allow' },
      { id: 'list_deals', name: 'List Deals', description: 'List open deals', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    description: 'Sync leads, opportunities, and accounts.',
    longDescription: 'Sync leads, opportunities, and accounts with Salesforce.',
    pipedreamApp: 'salesforce',
    brandColor: '#00A1E0',
    brandLabel: 'SF',
    actions: [
      { id: 'create_lead', name: 'Create Lead', description: 'Create a new lead record', defaultPermission: 'ask' },
      { id: 'update_opportunity', name: 'Update Opportunity', description: 'Update opportunity fields', defaultPermission: 'ask' },
      { id: 'search_records', name: 'Search Records', description: 'Search Salesforce objects', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Create pages, update databases, and search workspace.',
    longDescription: 'Create pages, update databases, and search your Notion workspace.',
    pipedreamApp: 'notion',
    brandColor: '#000000',
    brandLabel: 'N',
    actions: [
      { id: 'create_page', name: 'Create Page', description: 'Create a new Notion page', defaultPermission: 'ask' },
      { id: 'update_database', name: 'Update Database', description: 'Add or edit database rows', defaultPermission: 'ask' },
      { id: 'search_pages', name: 'Search Pages', description: 'Search workspace content', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'stripe',
    name: 'Stripe',
    description: 'View payments, customers, and subscriptions.',
    longDescription: 'View payments, customers, and subscription data.',
    pipedreamApp: 'stripe',
    brandColor: '#635BFF',
    brandLabel: 'St',
    actions: [
      { id: 'list_payments', name: 'List Payments', description: 'List recent charges', defaultPermission: 'allow' },
      { id: 'create_customer', name: 'Create Customer', description: 'Create a Stripe customer', defaultPermission: 'ask' },
      { id: 'refund_payment', name: 'Refund Payment', description: 'Issue a payment refund', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'zendesk',
    name: 'Zendesk',
    description: 'Manage support tickets and customer requests.',
    longDescription: 'Manage support tickets and customer requests.',
    pipedreamApp: 'zendesk',
    brandColor: '#03363D',
    brandLabel: 'Z',
    actions: [
      { id: 'create_ticket', name: 'Create Ticket', description: 'Open a new support ticket', defaultPermission: 'ask' },
      { id: 'update_ticket', name: 'Update Ticket', description: 'Change ticket status or assignee', defaultPermission: 'ask' },
      { id: 'list_tickets', name: 'List Tickets', description: 'List open tickets', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'intercom',
    name: 'Intercom',
    description: 'Send messages and manage customer conversations.',
    longDescription: 'Send messages and manage customer conversations.',
    pipedreamApp: 'intercom',
    brandColor: '#286EFA',
    brandLabel: 'In',
    actions: [
      { id: 'send_message', name: 'Send Message', description: 'Send an Intercom message', defaultPermission: 'ask' },
      { id: 'list_conversations', name: 'List Conversations', description: 'List recent conversations', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Search profiles and manage outreach.',
    longDescription: 'Search profiles and manage professional outreach.',
    pipedreamApp: 'linkedin',
    brandColor: '#0A66C2',
    brandLabel: 'Li',
    actions: [
      { id: 'search_profiles', name: 'Search Profiles', description: 'Search LinkedIn profiles', defaultPermission: 'allow' },
      { id: 'send_connection', name: 'Send Connection', description: 'Send connection request', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    description: 'Create events and check availability.',
    longDescription: 'Create events, check availability, and manage calendars.',
    pipedreamApp: 'google_calendar',
    brandColor: '#4285F4',
    brandLabel: 'Cal',
    actions: [
      { id: 'create_event', name: 'Create Event', description: 'Schedule a calendar event', defaultPermission: 'ask' },
      { id: 'list_events', name: 'List Events', description: 'List upcoming events', defaultPermission: 'allow' },
      { id: 'find_free_time', name: 'Find Free Time', description: 'Check availability slots', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'airtable',
    name: 'Airtable',
    description: 'Read and write records in Airtable bases.',
    longDescription: 'Read and write records in Airtable bases.',
    pipedreamApp: 'airtable_oauth',
    brandColor: '#FCBF00',
    brandLabel: 'At',
    actions: [
      { id: 'create_record', name: 'Create Record', description: 'Add a row to a table', defaultPermission: 'ask' },
      { id: 'update_record', name: 'Update Record', description: 'Update existing record', defaultPermission: 'ask' },
      { id: 'list_records', name: 'List Records', description: 'List records in a table', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'trello',
    name: 'Trello',
    description: 'Manage boards, lists, and cards.',
    longDescription: 'Manage boards, lists, and cards in Trello.',
    pipedreamApp: 'trello',
    brandColor: '#0079BF',
    brandLabel: 'T',
    actions: [
      { id: 'create_card', name: 'Create Card', description: 'Create a new card', defaultPermission: 'ask' },
      { id: 'move_card', name: 'Move Card', description: 'Move card between lists', defaultPermission: 'ask' },
      { id: 'list_boards', name: 'List Boards', description: 'List accessible boards', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'asana',
    name: 'Asana',
    description: 'Create tasks and track project work.',
    longDescription: 'Create tasks and track project work in Asana.',
    pipedreamApp: 'asana',
    brandColor: '#F06A6A',
    brandLabel: 'As',
    actions: [
      { id: 'create_task', name: 'Create Task', description: 'Create a new task', defaultPermission: 'ask' },
      { id: 'complete_task', name: 'Complete Task', description: 'Mark task as complete', defaultPermission: 'ask' },
      { id: 'list_projects', name: 'List Projects', description: 'List workspace projects', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    description: 'Upload, download, and share files.',
    longDescription: 'Upload, download, and share files in Dropbox.',
    pipedreamApp: 'dropbox',
    brandColor: '#0061FF',
    brandLabel: 'Db',
    actions: [
      { id: 'upload_file', name: 'Upload File', description: 'Upload a file', defaultPermission: 'ask' },
      { id: 'download_file', name: 'Download File', description: 'Download a file', defaultPermission: 'allow' },
      { id: 'list_folder', name: 'List Folder', description: 'List folder contents', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'zoom',
    name: 'Zoom',
    description: 'Schedule meetings and manage recordings.',
    longDescription: 'Schedule meetings and manage Zoom recordings.',
    pipedreamApp: 'zoom',
    brandColor: '#2D8CFF',
    brandLabel: 'Zm',
    actions: [
      { id: 'create_meeting', name: 'Create Meeting', description: 'Schedule a Zoom meeting', defaultPermission: 'ask' },
      { id: 'list_meetings', name: 'List Meetings', description: 'List upcoming meetings', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'shopify',
    name: 'Shopify',
    description: 'Manage products, orders, and customers.',
    longDescription: 'Manage products, orders, and customers in Shopify.',
    pipedreamApp: 'shopify',
    brandColor: '#96BF48',
    brandLabel: 'Sh',
    actions: [
      { id: 'list_orders', name: 'List Orders', description: 'List recent orders', defaultPermission: 'allow' },
      { id: 'update_inventory', name: 'Update Inventory', description: 'Update product inventory', defaultPermission: 'ask' },
      { id: 'create_product', name: 'Create Product', description: 'Add a new product', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    description: 'Manage email campaigns and audiences.',
    longDescription: 'Manage email campaigns and audience lists.',
    pipedreamApp: 'mailchimp',
    brandColor: '#FFE01B',
    brandLabel: 'Mc',
    actions: [
      { id: 'add_subscriber', name: 'Add Subscriber', description: 'Add contact to audience', defaultPermission: 'ask' },
      { id: 'list_campaigns', name: 'List Campaigns', description: 'List email campaigns', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'jira',
    name: 'Jira',
    description: 'Create issues and track sprints.',
    longDescription: 'Create issues and track sprints in Jira.',
    pipedreamApp: 'jira',
    brandColor: '#0052CC',
    brandLabel: 'Ji',
    actions: [
      { id: 'create_issue', name: 'Create Issue', description: 'Create a Jira issue', defaultPermission: 'ask' },
      { id: 'update_issue', name: 'Update Issue', description: 'Update issue status', defaultPermission: 'ask' },
      { id: 'search_issues', name: 'Search Issues', description: 'Search with JQL', defaultPermission: 'allow' },
    ],
  },
]

export const EXTERNAL_TOOLS: ConnectorDefinition[] = [
  {
    id: 'web_search',
    name: 'Web Search',
    description: 'Search the public web for live information.',
    longDescription: 'Search the public web for live information.',
    brandColor: '#6366F1',
    brandLabel: 'W',
    actions: [
      { id: 'search', name: 'Search Web', description: 'Run a web search query', defaultPermission: 'allow' },
    ],
  },
  {
    id: 'code_runner',
    name: 'Code Runner',
    description: 'Execute sandboxed code snippets.',
    longDescription: 'Execute sandboxed code snippets in a secure sandbox.',
    brandColor: '#10B981',
    brandLabel: 'Cr',
    actions: [
      { id: 'run_python', name: 'Run Python', description: 'Execute Python in sandbox', defaultPermission: 'ask' },
      { id: 'run_js', name: 'Run JavaScript', description: 'Execute JS in sandbox', defaultPermission: 'ask' },
    ],
  },
  {
    id: 'file_reader',
    name: 'File Reader',
    description: 'Read uploaded documents and PDFs.',
    longDescription: 'Read uploaded documents, PDFs, and spreadsheets.',
    brandColor: '#F59E0B',
    brandLabel: 'Fr',
    actions: [
      { id: 'read_pdf', name: 'Read PDF', description: 'Extract text from PDF', defaultPermission: 'allow' },
      { id: 'read_csv', name: 'Read CSV', description: 'Parse CSV files', defaultPermission: 'allow' },
    ],
  },
]
