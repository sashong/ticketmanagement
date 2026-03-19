import { Component, Output, EventEmitter, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Firestore, updateDoc, doc, setDoc,  collection, addDoc, collectionData,where,query,orderBy,serverTimestamp} from '@angular/fire/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { Observable } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Inject } from '@angular/core';
import { uploadBytesResumable } from '@angular/fire/storage';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { NgFor, NgIf } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatRadioModule } from '@angular/material/radio';
import { MatChipInputEvent } from '@angular/material/chips';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { ViewEncapsulation } from '@angular/core';
import { MatListModule } from '@angular/material/list';
import { FormControl, Validators } from '@angular/forms';
import { ChangeDetectionStrategy } from '@angular/core';
import { provideNativeDateAdapter } from '@angular/material/core';
import { Storage } from '@angular/fire/storage';
import { getDocs } from '@angular/fire/firestore';
import { Timestamp, DocumentReference } from '@angular/fire/firestore';
import { ChangeDetectorRef } from '@angular/core';

interface AppUser {
  id: string;
  name: string;
}
@Component({
  selector: 'app-add-ticket',
  imports: [
    CommonModule,
    FormsModule,
    MatChipsModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatOptionModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatListModule,
    MatDialogModule
  ],
  providers:[
    provideNativeDateAdapter()
  ],
  changeDetection: ChangeDetectionStrategy.Default,
  templateUrl: './add-ticket-dialog.component.html',
  styleUrls: ['./add-ticket-dialog.component.css'],
})
export class AddTicketComponent implements OnInit {
  storage = inject(Storage);
  mediaPreviewUrl: string | null = null;
  selectedFile: File | null = null;
  uploadError: string | null = null;
  isImage: boolean = true;
  isSaving: boolean = false;
  teams: any[] = [];
  selectedTeamId: string = '';
  isEditMode: boolean = false;
  editTicketId: string | null = null;
  constructor(
    public dialogRef: MatDialogRef<AddTicketComponent>,
    @Inject(MAT_DIALOG_DATA) public data:any, private cdr: ChangeDetectorRef
  ) {}

  close() {
    this.dialogRef.close();
  }

  @Input() defaultReportedBy: string | null = null;
  firestore = inject(Firestore);

  // Ticket object
  ticket = {
    software: '',
    screen: '',
    issue: '',
    priority: '',
    description: '',
    date: '',
    assignedTo:[] as string[],
    reportedBy:'',
    status: '',
    category: [] as string[],
    notes: '',
    type: '',
    resolvedAt: null as Timestamp | null
  };
  submitted = false;
  reportedBySearchText: string = '';
  assignedToSearchText: string = '';
  filteredReportedByUsers: AppUser[] = [];
  ticketStatuses$!: Observable<any[]>;
  ticketCategories$!: Observable<any[]>;
  softwareList$!: Observable<any[]>;
  ticketUsers$!: Observable<AppUser[]>;
  filteredAssignedToUsers: any[] = [];
  allUsers: any[] = [];
  reminderEnabled: boolean = false;
  reminderDate: string = '';
  reminderTime: string = '10:00';

  ngOnInit() {
    const teamCollection = collection(this.firestore, 'teams');
    collectionData(teamCollection, { idField: 'docid' })
      .subscribe(data => {
        this.teams = data;
      });
    this.ticket.date = new Date().toISOString().slice(0, 10);
    if (this.defaultReportedBy) {
      this.ticket.reportedBy = this.defaultReportedBy;
    }
    // ── EDIT MODE: pre-fill from existing ticket ──
    if (this.data?.editTicket) {
        console.log('EDIT TICKET DATA:', JSON.stringify(this.data.editTicket));
      this.isEditMode = true;
      this.editTicketId = this.data.editTicket.id;
      const t = this.data.editTicket;
      this.ticket = {
        software:   t.software   || '',
        screen:     t.screen     || '',
        issue:      t.issue      || '',
        priority:   t.priority   || '',
        description:t.description|| '',
        date:       t.date       || new Date().toISOString().slice(0, 10),
        assignedTo: Array.isArray(t.assignedTo) ? [...t.assignedTo] : [],
        reportedBy: t.reportedBy || '',
        status:     t.status     || '',
        category:   Array.isArray(t.category) ? [...t.category] : [],
        notes:      t.notes      || '',
        type:        t.type        || '',
        resolvedAt: t.resolvedAt || null
      };
      this.selectedTeamId = t.teamId ?? '';
      this.cdr.detectChanges();
    }


    // Load collections
    const softwareCollection = collection(this.firestore, 'softwares');
    this.softwareList$ = collectionData(softwareCollection, { idField: 'id' });
    const statusCollection = collection(this.firestore, 'ticket_statuses');
    this.ticketStatuses$ = collectionData(statusCollection, { idField: 'id' });
    const categoryCollection = collection(this.firestore, 'ticket_categories');
    this.ticketCategories$ = collectionData(categoryCollection, { idField: 'id' });
    const userCollection = query(collection(this.firestore, 'users_roles'), where('ahmember', '==', true),orderBy('name', 'asc'));
    this.ticketUsers$ = collectionData(userCollection, { idField: 'id' }) as Observable<AppUser[]>;
    this.ticketUsers$.subscribe(users => {
      this.allUsers = users.filter(user => user.name && user.name.trim() !== '');
      this.filteredReportedByUsers = this.allUsers;
      this.filteredAssignedToUsers = this.allUsers;

      // In edit mode, show the reported-by name in the search input
      if (this.isEditMode && this.ticket.reportedBy) {
        const found = this.allUsers.find(u => u.id === this.ticket.reportedBy);
        if (found) this.reportedBySearchText = found.name;
      }
      this.cdr.detectChanges();
    });
    getDocs(userCollection).then(snapshot => {
      snapshot.forEach(doc => {
        console.log('📄 User doc:', doc.id, doc.data());
      });
    });
  }

  onCategorySelectionChange(event: any): void {
   this.ticket.category = event.source.selectedOptions.selected.map((option: any) => option.value);
  }

  onCheckboxChange(event: Event, categoryName: string): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      if (!this.ticket.category.includes(categoryName)) {
        this.ticket.category.push(categoryName);
      }
    } else {
      this.ticket.category = this.ticket.category.filter(c => c !== categoryName);
    }
    this.cdr.detectChanges();
  }

  async confirmDelete() {
    if (!this.editTicketId) {
      alert('Cannot delete: ticket ID is missing.');
      return;
    }
    const confirmed = confirm('Are you sure you want to delete this ticket? It will be moved to the Bin.');
    if (!confirmed) return;
    try {
      const ticketRef = doc(this.firestore, `tickets/${this.editTicketId}`);
      await updateDoc(ticketRef, {
        isDeleted: true,
        deletedAt: serverTimestamp()
      });
      this.dialogRef.close({ deleted: true });
    } catch (error) {
      console.error('Error deleting ticket:', error);
      alert('Failed to delete the ticket. Please try again.');
    }
  }

  onMediaSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.selectedFile = input.files[0];
      this.isImage = this.selectedFile.type.startsWith('image');
      this.uploadError = null;

      const reader = new FileReader();
      reader.onload = e => {
        this.mediaPreviewUrl = e.target?.result as string;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(this.selectedFile);
    }
  }

  filterReportedByUsers() {
    if (!this.reportedBySearchText) {
      this.filteredReportedByUsers = this.allUsers;
    } else {
      this.filteredReportedByUsers = this.allUsers.filter(user =>
        user.name.toLowerCase().includes(this.reportedBySearchText.toLowerCase())
      );
    }
    this.cdr.detectChanges();
  }

  // filterAssignedToUsers() {
  // if (!this.assignedToSearchText) {
  //   this.filteredAssignedToUsers = this.allUsers;
  // } else {
  //   this.filteredAssignedToUsers = this.allUsers.filter(user =>
  //     user.name.toLowerCase().includes(this.assignedToSearchText.toLowerCase()) &&
  //     !this.ticket.assignedTo.includes(user.id)
  //   );
  // }
  //   this.cdr.detectChanges();
  // }

  filterAssignedToUsers() {
    const search = this.assignedToSearchText?.toLowerCase() || '';

    this.filteredAssignedToUsers = this.allUsers.filter(user =>
      user.name.toLowerCase().includes(search) &&
      !this.ticket.assignedTo.includes(user.id)
    );
  }

  onAssignedToSelected(event: any) {
    const user = event.option.value;
    if (!this.ticket.assignedTo.includes(user.id)) {
      this.ticket.assignedTo.push(user.id);
    }
  }

  removeAssignedUser(userId: string) {
    this.ticket.assignedTo =
      this.ticket.assignedTo.filter(id => id !== userId);
  }

  // onAssignedToSelected(event: any) {
  //   const selectedUser = event.option.value;
  //   if (!this.ticket.assignedTo.includes(selectedUser.id)) {
  //     this.ticket.assignedTo.push(selectedUser.id);
  //   }
  //   this.assignedToSearchText = '';
  //   this.filteredAssignedToUsers = this.allUsers.filter(user =>
  //     !this.ticket.assignedTo.includes(user.id)
  //   );
  //   this.cdr.detectChanges();
  // }

  // removeAssignedUser(userId: string) {
  //   this.ticket.assignedTo = this.ticket.assignedTo.filter(id => id !== userId);
  //   this.filteredAssignedToUsers = this.allUsers.filter(user =>
  //     !this.ticket.assignedTo.includes(user.id)
  //   );
  //   this.cdr.detectChanges();
  // }

  getUserNameById(userId: string): string {
    const user = this.allUsers.find(u => u.id === userId);
    return user ? user.name : userId;
  }

  // displayAssignedUsers = (): string => {
  //   return '';
  // }

  displayUserName(user: any): string {
    return user && user.name ? user.name : '';
  }

  onReportedBySelected(event: any) {
    this.ticket.reportedBy = event.option.value.id;
    this.reportedBySearchText = event.option.value.name;
  }


  async saveTicket() {
    if (this.isSaving) {
      return;
    }
    this.submitted = true;
    if (
      !this.ticket.software ||
      !this.ticket.screen ||
      !this.ticket.issue ||
      !this.ticket.priority ||
      // !this.selectedTeamId ||
      !this.ticket.reportedBy
    ) {
      alert('Please fill all required fields: Software, Screen, Issue, Priority, Team, and Reported By.');
      return;
    }

    this.isSaving = true;
    try {
      let mediaUrl: string | null = null;
      if (this.selectedFile) {
        const path = `tickets/${Date.now()}_${this.selectedFile.name}`;
        const fileRef = ref(this.storage, path);
        const uploadTask = await uploadBytes(fileRef, this.selectedFile);
        mediaUrl = await getDownloadURL(fileRef);
      }
      // let assignedToValue: string[] = [];
      // if (Array.isArray(this.ticket.assignedTo)) {
      //   assignedToValue = this.ticket.assignedTo;
      // }
      let reportedByValue = '';
      if (
        typeof this.ticket.reportedBy === 'object' &&
        this.ticket.reportedBy !== null &&
        'id' in this.ticket.reportedBy
      ) {
        reportedByValue = (this.ticket.reportedBy as AppUser).id;
      } else if (typeof this.ticket.reportedBy === 'string') {
        reportedByValue = this.ticket.reportedBy;
      }
      const ticketsCollection = collection(this.firestore, 'tickets');
      const ticketData = {
        ...this.ticket,
        teamId: this.selectedTeamId,
        assignedTo: this.ticket.assignedTo || [],
        reportedBy: reportedByValue,
        createdAt: serverTimestamp(),
        mediaUrl: mediaUrl || null
      };
      if (this.isEditMode && this.editTicketId) {
        const ticketRef = doc(this.firestore, `tickets/${this.editTicketId}`);
        await setDoc(ticketRef, ticketData, { merge: true });
      } else {
        await addDoc(ticketsCollection, ticketData);
      }
      this.cdr.detectChanges();
      this.dialogRef.close();
    } catch (error) {
      this.isSaving = true;
      console.error('Error adding ticket:', error);
      alert('Failed to save the ticket. Please try again.');
    }
  }
}
