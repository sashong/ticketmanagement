import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { collection, addDoc } from '@angular/fire/firestore';
import { query, where, orderBy, collectionData, DocumentReference } from '@angular/fire/firestore';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatOptionModule } from '@angular/material/core';


interface AppUser {  id: string;  name: string; profile_ref?: DocumentReference;}

@Component({
  selector: 'app-add-team',
  standalone: true,
  templateUrl: './add-team.component.html',
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatChipsModule,
    MatAutocompleteModule,
    MatOptionModule
  ]
})
export class AddTeamComponent {

  teamname = '';
  description = '';
  loading = false;
  teamMembers: string[] = []; // ✅ store profile IDs
  teamMemberSearchText: string = '';
  filteredTeamMembers: AppUser[] = [];
  allUsers: AppUser[] = [];

  constructor(
    private dialogRef: MatDialogRef<AddTeamComponent>,
    private firestore: Firestore
  ) {}

  ngOnInit() {
    const userCollection = query(
      collection(this.firestore, 'users_roles'),
      where('ahmember', '==', true),
      orderBy('name', 'asc')
    );

    collectionData(userCollection, { idField: 'id' })
      .subscribe((users: any[]) => {
        this.allUsers = users;
        this.filteredTeamMembers = users;
      });
  }

  filterTeamMembers() {
    if (!this.teamMemberSearchText) {
      this.filteredTeamMembers = this.allUsers;
    } else {
      this.filteredTeamMembers = this.allUsers.filter(user =>
        user.name.toLowerCase().includes(this.teamMemberSearchText.toLowerCase()) &&
        !this.teamMembers.includes(user.id)
      );
    }
  }

  getSelectedNames(): string {
    return this.teamMembers
      .map(id => this.getUserNameById(id))
      .join(', ');
  }

  displayUserName(user: any): string {
    return user && user.name ? user.name : '';
  }

  onTeamMemberSelected(event: any) {
    const user = event.option.value;
    const profileId = user.profile_ref?.id;
    if (profileId && !this.teamMembers.includes(profileId)) {
      this.teamMembers.push(profileId);
    }
    this.teamMemberSearchText = '';
  }

  removeTeamMember(userId: string) {
    this.teamMembers = this.teamMembers.filter(id => id !== userId);
  }

  getUserNameById(profileId: string): string {
    const user = this.allUsers.find(u => u.profile_ref?.id === profileId);
    return user ? user.name : profileId;
  }

  generatedocid(): string {
    return 'TEAM-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  async createTeam() {
    if (!this.teamname.trim()) return;

    this.loading = true;

    try {
      const docRef = doc(collection(this.firestore, 'teams'));

      await setDoc(docRef, {
        docid: docRef.id,
        teamname: this.teamname,
        members: this.teamMembers,
        createddate: new Date()
      });

      console.log('Team created with ID:', docRef.id);

      this.dialogRef.close(true);

    } catch (error) {
      console.error('Error creating team:', error);
    }

    this.loading = false;
  }

  close() {
    this.dialogRef.close();
  }
}
