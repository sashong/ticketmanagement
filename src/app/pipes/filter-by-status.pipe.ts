import { Pipe, PipeTransform } from '@angular/core';
@Pipe({
  name: 'filterTickets'
})
export class FilterTicketsPipe implements PipeTransform {
  transform(tickets: any[], filters: { status?: string, software?: string, category?: string, priority?: string }): any[] {
    if (!tickets) return [];

    return tickets.filter(ticket => {
      if (filters.status && ticket.status !== filters.status) {
        return false;
      }
      if (filters.software && ticket.software !== filters.software) {
        return false;
      }
      if (filters.category && ticket.category !== filters.category) {
        return false;
      }
      if (filters.priority && ticket.priority !== filters.priority) {
        return false;
      }
      return true;
    });
  }
}

