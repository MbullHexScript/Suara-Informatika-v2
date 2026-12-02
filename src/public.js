import { shell } from './components/shell.js'
import { homeHtml, mountHome } from './components/home.js'
import { complaintFormHtml, mountComplaintForm } from './components/complaint-form.js'
import { ticketStatusHtml, mountTicketStatus } from './components/ticket-status.js'

export function renderPublic(page = 'home') {
  shell(page === 'home' ? homeHtml() : complaintFormHtml() + ticketStatusHtml())
  if (page === 'home') mountHome()
  else { mountComplaintForm(); mountTicketStatus() }
}
