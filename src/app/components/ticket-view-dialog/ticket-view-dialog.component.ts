import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-ticket-view-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule
  ],
  templateUrl: './ticket-view-dialog.component.html',
  styleUrls: ['./ticket-view-dialog.component.css']
})
export class TicketViewDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<TicketViewDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { ticket: any, userMap: Map<string, string>, statusLogs: any[] }
  ) { }

  getAssignedToNames(): string[] {
    if (!this.data.ticket.assignedTo) return [];
    
    const assignedArray = Array.isArray(this.data.ticket.assignedTo) 
      ? this.data.ticket.assignedTo 
      : [this.data.ticket.assignedTo];
    
    return assignedArray
      .map((userId: string) => this.data.userMap.get(userId))
      .filter((name: string | undefined) => name !== undefined) as string[];
  }

  getCategoryString(): string {
    if (!this.data.ticket.category) return '';
    return Array.isArray(this.data.ticket.category) 
      ? this.data.ticket.category.join(', ') 
      : this.data.ticket.category;
  }

  getReportedByName(): string {
    const reportedBy = this.data.ticket.reportedBy?.id || this.data.ticket.reportedBy;
    return this.data.userMap.get(reportedBy) || 'Unknown';
  }

  isImage(url: string): boolean {
    return /\.(jpg|jpeg|png)(\?|$)/i.test(url);
  }

  isVideo(url: string): boolean {
    return /\.mp4(\?|$)/i.test(url);
  }

  close(): void {
    this.dialogRef.close();
  }
}