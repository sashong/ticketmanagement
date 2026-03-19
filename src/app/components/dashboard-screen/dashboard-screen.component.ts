import { Component, OnInit, OnDestroy, HostListener, ElementRef } from '@angular/core';
import { Firestore, DocumentReference, collectionData, collection, doc, setDoc, where, deleteDoc, updateDoc, serverTimestamp, addDoc, getDoc, getDocs, orderBy } from '@angular/fire/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';
import { Auth } from '@angular/fire/auth';
import { DocumentData, QuerySnapshot, QueryDocumentSnapshot } from 'firebase/firestore';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { AddTicketComponent } from '../add-ticket-dialog/add-ticket-dialog.component';
import { AuthService } from '../../services/auth.service';
import { query, onSnapshot } from 'firebase/firestore';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ViewEncapsulation } from '@angular/core';
import { FilterTicketsPipe } from '../../pipes/filter-by-status.pipe';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule, MatChip, MatChipListbox } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ChangeDetectorRef, inject } from '@angular/core';
import { TicketViewDialogComponent } from '../ticket-view-dialog/ticket-view-dialog.component';
import { AddTeamComponent } from '../add-team/add-team.component';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';



@Component({
  selector: 'app-dashboard-screen',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatChipsModule,
    MatIconModule,
    MatDialogModule,
    MatButtonModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatInputModule,
    DragDropModule
  ],
  templateUrl: './dashboard-screen.component.html',
  styleUrls: ['./dashboard-screen.component.css'],
})
export class DashboardScreenComponent implements OnInit, OnDestroy {
  cd = inject(ChangeDetectorRef);
  currentRoleId: string | null = null;
  hiddenTicketIds: string[] = []
  userMap: Map<string, string> = new Map();
  userName: string | null = null;

  criticalCount: number = 0;
  urgentCount: number = 0;
  importantCount: number = 0;
  nicetohaveCount: number = 0;
  totalOpenedCount: number = 0;

  assignedToSearchText: string = '';
  filteredAssignedToUsers: any[] = [];

  bugCount = 0;
  featureCount = 0;
  omissionCount = 0;
  loopholeCount = 0;
  uxEnhancementCount = 0;
  featureTestingCount = 0;
  operatorErrorCount = 0;
  Count = 0;

  totalIssues = 0;
  pendingCount = 0;
  resolvedCount = 0;

  selectedStatus: string = 'All';
  selectedSoftware: string = 'All';
  selectedCategory: string = 'All';
  selectedPriority: string = 'All';

  myTicketsCount: number = 0;
  currentUserId: string | null = null;
  isMyTicketsActive: boolean = false;

  assignedToEditSearchText: string = '';
  filteredAssignedToEditUsers: any[] = [];

  softwareStats: { name: string; total: number; pending: number; resolved: number }[] = [];
  resolvedTodayCount = 0;
  isDeveloper: boolean = false;
  isAdmin: boolean = false;
  showLogout = false;
  filterText: string = '';
  ticketStatuses: string[] = ['Opened', 'In Testing', 'In Development', 'Rework', 'Resolved'];
  statusDocs: any[] = [];
  ticketCategories: string[] = [];
  categoryDocs: any[] = [];
  ticketSoftware: string[] = [];
  softwareDocs: any[] = [];
  tickets: any[] = [];
  activeFilters: { key: string, label: string }[] = [];
  filteredTickets: any[] = [];
  groupedTicketsByStatus: { [key: string]: any[] } = {};
  showAddTicketModal = false;
  showManageStatusModal = false;
  showManageCategoryModal = false;
  showManageSoftwareModal = false;
  newStatus: string = '';
  newCategory: string = '';
  newSoftware: string = '';
  expandedTicketIds: Set<string> = new Set();
  editingStatusIndex: number | null = null;
  editedStatusName: string = '';
  editingCategoryIndex: number | null = null;
  editedCategoryName: string = '';
  editingSoftwareIndex: number | null = null;
  editedSoftwareName: string = '';
  userNames: string[] = [];
  teams: any[] = [];
  selectedTeam: string | null = null;
  allUsers: any[] = [];
  editableTicket: any = {
    assignedTo: []
  };
  totalAllCount: number = 0;
  otherTeams: any[] = [];
  otherTeamsOpen: boolean = false;
  deletedCount: number = 0;
  showBinModal: boolean = false;
  deletedTickets: any[] = [];
  binTeamFilter: string = 'all';
  isUnassignedExpanded: boolean = true;
  unassignedTicketsCount: number = 0;
  groupedUnassignedByStatus: { [key: string]: any[] } = {};
  ticketScope: 'all' | 'mine' = 'all';
  allTicketsCount: number = 0;
  selectedTeamLabel: string = 'All Teams';
  myTeams: any[] = [];
  inlineEditSoftwareId: string | null = null;
  inlineEditSoftwareName: string = '';
  inlineEditCategoryId: string | null = null;
  inlineEditCategoryName: string = '';
  private isDragging = false;
  private mouseDownTimeout: any = null;

  private authSubscription: Subscription | null = null;
  private ticketsSubscription: Subscription | null = null;
  private statusesSubscription: Subscription | null = null;
  private categoriesSubscription: Subscription | null = null;
  private softwareSubscription: Subscription | null = null;
  private usersSubscription: Subscription | null = null;
  constructor(
    private authService: AuthService,
    private firestore: Firestore,
    private auth: Auth,
    private router: Router,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private eRef: ElementRef
  ) { }

  ngOnInit(): void {

    const userCollection = query(
      collection(this.firestore, 'users_roles'),
      where('ahmember', '==', true),
      orderBy('name', 'asc')
    );

    collectionData(userCollection, { idField: 'id' }).subscribe((users: any[]) => {
      this.allUsers = users;
    });
    const teamCollection = collection(this.firestore, 'teams');
    collectionData(teamCollection, { idField: 'docid' })
      .subscribe(data => {
        this.teams = data.filter((t: any) => !t.isDeleted);
        this.updateOtherTeams();
      });
    onAuthStateChanged(this.auth, async (user) => {
      if (!user || !user.email) return;
      try {
        const q = query(
          collection(this.firestore, 'profile_data'), where('email', '==', user.email))
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docSnap = snap.docs[0];
          const roleRef = docSnap.data()['role_ref'];
          if (typeof roleRef === 'string') {
            this.currentRoleId = roleRef.split('/').pop()!;
            this.currentUserId = this.currentRoleId;
          } else if (roleRef && typeof roleRef.id === 'string') {
            this.currentRoleId = roleRef.id;
            this.currentUserId = roleRef.id;
          }
          // this.updateMyTicketsCount();
          this.updateOtherTeams();
          this.cdr.detectChanges();
        } else {
          console.warn('No profile_data document found with email:', user.email)
        }
      } catch (err) {
        console.error('Failed to fetch profile_data by email:', err)
      }
    });
    this.getUser();
    this.getAllUsers();
    this.fetchStatuses();
    this.fetchCategories();
    this.fetchSoftware();
    this.fetchUsers();
    this.filteredTickets = this.tickets;
    this.groupTicketsByStatus();
    this.updateTotalOpenedCount();
    this.loadPriorityCounts();
    this.calculateResolvedTodayCount(this.tickets);
  }

  clearMyTickets(): void {
    this.isMyTicketsActive = false;
    this.activeFilters = this.activeFilters.filter(f => f.key !== 'myTickets');
    this.applyFilter();
  }

  clearTeamFilter(): void {
    this.selectedTeam = null;
    this.applyFilter();
  }

  getTotalCount(): number {
    return this.tickets.filter(t => !t.isDeleted).length;
  }

  setScope(scope: 'all' | 'mine'): void {
    this.ticketScope = scope;
    this.isMyTicketsActive = scope === 'mine';
    this.applyFilter();
  }

  getTeamCount(teamId: string): number {
    return this.tickets.filter(t => t.teamId === teamId && !t.isDeleted).length;
  }

  getTeamColor(teamId: string): string {
    const team = this.teams.find(t => t.docid === teamId);
    return team?.color || '#94a3b8';
  }

  openEditTeam(team: any, event: MouseEvent): void {
    event.stopPropagation();
    // wire to your existing edit team dialog if you have one
    console.log('Edit team:', team);
  }

  onCardMouseDown(event: MouseEvent): void {
    this.isDragging = false;
  }

  onCardClick(ticket: any, event: MouseEvent): void {
    if (this.isDragging) {
      this.isDragging = false;
      return;
    }
    this.openEditTicketModal(ticket);
  }

  onCdkDragStarted(): void {
    this.isDragging = true;
  }

  toggleOtherTeams(): void {
    this.otherTeamsOpen = !this.otherTeamsOpen;
  }

  getContentTitle(): string {
    if (!this.selectedTeam) return 'All Teams — All Tickets';
    const team = this.teams.find(t => t.docid === this.selectedTeam);
    return team ? `${team.teamname} — Tickets` : 'Tickets';
  }

  openBin(): void {
    this.loadDeletedTickets();
    this.showBinModal = true;
  }

  closeBin(): void {
    this.showBinModal = false;
    this.deletedTickets = [];
    this.binTeamFilter = 'all';
  }

  loadDeletedTickets(): void {
    const ticketsCollection = collection(this.firestore, 'tickets');
    const q = query(ticketsCollection, where('isDeleted', '==', true));
    getDocs(q).then(snapshot => {
      this.deletedTickets = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      this.cdr.detectChanges();
    });
  }

  getFilteredBinTickets(): any[] {
    if (this.binTeamFilter === 'all') return this.deletedTickets;
    return this.deletedTickets.filter(t => t.teamId === this.binTeamFilter);
  }

  restoreTicket(ticket: any): void {
    if (!confirm('Restore ticket "' + (ticket.issue || ticket.title) + '"?')) return;
    const docRef = doc(this.firestore, 'tickets', ticket.id);
    updateDoc(docRef, {
      isDeleted: false,
      deletedAt: null,
      deletedBy: null
    }).then(() => {
      this.deletedTickets = this.deletedTickets.filter(t => t.id !== ticket.id);
      this.fetchTickets();
      this.cdr.detectChanges();
    });
  }

  getBinTeamName(teamId: string): string {
    const team = this.teams.find(t => t.docid === teamId);
    return team ? team.teamname : '—';
  }

  startInlineEditSoftware(sw: any) { this.inlineEditSoftwareId = sw.id; this.inlineEditSoftwareName = sw.name; }
  async saveInlineEditSoftware() {
    if (!this.inlineEditSoftwareId || !this.inlineEditSoftwareName.trim()) return;
    await setDoc(doc(this.firestore, `softwares/${this.inlineEditSoftwareId}`), { name: this.inlineEditSoftwareName.trim() }, { merge: true });
    this.inlineEditSoftwareId = null; this.inlineEditSoftwareName = '';
  }
  async deleteSoftware(sw: any) {
    if (!confirm(`Delete "${sw.name}"?`)) return;
    await deleteDoc(doc(this.firestore, `softwares/${sw.id}`));
  }
  startInlineEditCategory(cat: any) { this.inlineEditCategoryId = cat.id; this.inlineEditCategoryName = cat.name; }
  async saveInlineEditCategory() {
    if (!this.inlineEditCategoryId || !this.inlineEditCategoryName.trim()) return;
    await setDoc(doc(this.firestore, `ticket_categories/${this.inlineEditCategoryId}`), { name: this.inlineEditCategoryName.trim() }, { merge: true });
    this.inlineEditCategoryId = null; this.inlineEditCategoryName = '';
  }
  async deleteCategory(cat: any) {
    if (!confirm(`Delete "${cat.name}"?`)) return;
    await deleteDoc(doc(this.firestore, `ticket_categories/${cat.id}`));
  }
  getSoftwareTicketCount(name: string): number { return this.tickets.filter(t => t.software === name).length; }
  getCategoryTicketCount(name: string): number { return this.tickets.filter(t => Array.isArray(t.category) && t.category.includes(name)).length; }

  // updateMyTicketsCount(): void {
  //   if (!this.currentUserId) {
  //     this.myTicketsCount = 0;
  //     return;
  //   }

  //   this.myTicketsCount = this.tickets.filter(ticket => {
  //     const assignedTo = Array.isArray(ticket.assignedTo)
  //       ? ticket.assignedTo
  //       : [ticket.assignedTo];
  //     return assignedTo.includes(this.currentUserId) && ticket.status !== 'Resolved';
  //   }).length;
  // }

  getTeamNameById(teamId: string): string {
    const team = this.teams.find(t => t.docid === teamId);
    return team ? team.teamname : 'No Team';
  }

  //Loads all users and maps IDs to names.
  async getAllUsers() {
    const usersCollection = query(collection(this.firestore, 'users_roles'), where('ahmember', '==', true));
    const snapshot = await getDocs(usersCollection);
    this.userMap.clear();
    this.allUsers = [];
    snapshot.forEach((doc) => {
      const userData = doc.data();
      const uid = doc.id;
      const name = userData['name'];
      if (uid && name) {
        this.userMap.set(uid, name);
        this.allUsers.push({ uid, name });
      }
    });
    await this.fetchTickets();
  }

  getAssignedUserNames(assignedToIds: any): string {
    if (!assignedToIds) return 'Unassigned';
    let ids: string[];
    if (Array.isArray(assignedToIds)) {
      ids = assignedToIds;
    } else if (typeof assignedToIds === 'string') {
      ids = assignedToIds.trim() ? [assignedToIds] : [];
    } else {
      ids = [];
    }
    if (ids.length === 0) return 'Unassigned';
    const names = ids
      .map(id => this.userMap.get(id))
      .filter(name => name)
      .join(', ');
    return names || 'Unassigned';
  }

  getUser() {
    this.authSubscription = this.authService.getUser().subscribe(async user => {
      if (!user) return;
      try {
        const profileQuery = query(collection(this.firestore, 'profile_data'), where('email', '==', user.email));
        const profileSnap = await getDocs(profileQuery);
        if (profileSnap.empty) {
          console.error(`No profile_data found for email: ${user.email}`);
          this.userName = 'No Name';
          this.isAdmin = false;
          this.isDeveloper = false;
          return;
        }
        const profileDoc = profileSnap.docs[0];
        const profileId = profileDoc.id;
        const roleQuery = query(collection(this.firestore, 'users_roles'), where('profile_ref', '==', doc(this.firestore, `profile_data/${profileId}`)));
        const roleSnap = await getDocs(roleQuery);
        if (roleSnap.empty) {
          this.userName = 'No Name';
          this.isAdmin = false;
          this.isDeveloper = false;
          return;
        }
        const roleData = roleSnap.docs[0].data();
        this.userName = roleData['name'] || 'No Name';
        this.isAdmin = roleData['admin'] === true;
        this.isDeveloper = roleData["developer"];
      } catch (err) {
        console.error('Error in getUser():', err);
        this.userName = 'No Name';
        this.isAdmin = false;
        this.isDeveloper = false;
      }
      this.showLogout = false;
      this.cd.detectChanges?.();
    });
  }

  fetchUsers() {
    const usersCollection = query(collection(this.firestore, 'users_roles'), where('ahmember', '==', true));
    this.usersSubscription = collectionData(usersCollection, { idField: 'id' }).subscribe(data => {
      this.allUsers = data;
      this.userNames = data.map(user => user['name']);
    });
  }

  fetchTickets() {
    const ticketsCollection = collection(this.firestore, 'tickets');
    this.ticketsSubscription = collectionData(ticketsCollection, { idField: 'id' }).subscribe(data => {
      this.deletedCount = data.filter((ticket: any) => ticket.isDeleted).length;
      this.tickets = data.filter((ticket: any) => !ticket.isDeleted)
        .sort((a: any, b: any) => {
          const aTime = a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.seconds || 0;
          return bTime - aTime;
        });
      this.applyFilter();
      this.calculateResolvedTodayCount(this.tickets);
      this.updateTotalOpenedCount();
      this.updateIssueSummary();
      this.totalAllCount = this.tickets.filter(t => !t.isDeleted).length;
      // this.deletedCount = this.tickets.filter(t => t.isDeleted).length;
      this.myTicketsCount = this.tickets.filter(t => {
        const assignedTo = Array.isArray(t.assignedTo) ? t.assignedTo : [t.assignedTo];
        return assignedTo.includes(this.currentUserId) && t.status !== 'Resolved';
      }).length;
      this.updateCounts();
      // this.updateMyTicketsCount();
    });
  }

  updateOtherTeams(): void {
    if (!this.currentRoleId) {
      this.myTeams = [...this.teams];
      this.otherTeams = [];
      return;
    }
    this.myTeams = this.teams.filter((t: any) =>
      Array.isArray(t.memberIds) && t.memberIds.includes(this.currentRoleId)
    );
    this.otherTeams = this.teams.filter((t: any) =>
      !Array.isArray(t.memberIds) || !t.memberIds.includes(this.currentRoleId)
    );
    this.cdr.detectChanges();
  }

  //Logs the user out and redirects to home
  logout() {
    this.authService.logout().then(() => {
      this.router.navigate(['/']);
    }).catch(error => console.error('Logout failed:', error));
  }

  fetchStatuses() {
    const statusesCollection = collection(this.firestore, 'ticket_statuses');
    this.statusesSubscription = collectionData(query(statusesCollection, orderBy("sequence")), { idField: 'id' }).subscribe(data => {
      this.statusDocs = data;
      this.ticketStatuses = data.map(status => status['name']);
      this.applyFilter();
    });
  }

  fetchCategories() {
    const categoriesCollection = collection(this.firestore, 'ticket_categories');
    this.categoriesSubscription = collectionData(query(categoriesCollection, orderBy("name")), { idField: 'id' }).subscribe(data => {
      this.categoryDocs = data;
      this.ticketCategories = data.map(category => category['name']);
    });
  }

  fetchSoftware() {
    const softwareCollection = collection(this.firestore, 'softwares');
    this.softwareSubscription = collectionData(query(softwareCollection, orderBy("name")), { idField: 'id' }).subscribe(data => {
      this.softwareDocs = data;
      this.ticketSoftware = data.map(software => software['name']);
    });
  }

  // filterByTeam(teamId: string) {
  //   this.selectedTeam = teamId;
  //   this.applyFilter();
  // }

  filterMyTickets(): void {
    this.isMyTicketsActive = !this.isMyTicketsActive;

    if (this.isMyTicketsActive) {
      this.activeFilters = this.activeFilters.filter(f => f.key !== 'myTickets');
      this.activeFilters.push({ key: 'myTickets', label: 'My Tickets' });
    } else {
      this.activeFilters = this.activeFilters.filter(f => f.key !== 'myTickets');
    }

    this.applyFilter();
  }

  updateCounts() {
    const tickets = this.filteredTickets;
    this.criticalCount = tickets.filter(t => t.priority === 'Critical' && t.status !== 'Resolved').length;
    this.importantCount = tickets.filter(t => t.priority === 'Important' && t.status !== 'Resolved').length;
    this.urgentCount = tickets.filter(t => t.priority === 'Urgent' && t.status !== 'Resolved').length;
    this.nicetohaveCount = tickets.filter(t => t.priority === 'Nice to have' && t.status !== 'Resolved').length;
    const categories = tickets.flatMap(t => t.category || []);
    this.bugCount = categories.filter(c => c === 'Bug').length;
    this.featureCount = categories.filter(c => c === 'Feature Request').length;
    this.loopholeCount = categories.filter(c => c === 'Loophole').length;
    this.uxEnhancementCount = categories.filter(c => c === 'UX Enhancement').length;
    this.featureTestingCount = categories.filter(c => c === 'Feature Testing').length;
    this.operatorErrorCount = categories.filter(c => c === 'Operator Error').length;
    this.totalIssues = tickets.length;
    this.resolvedCount = tickets.filter(t => t.status === 'Resolved').length;
    this.pendingCount = this.totalIssues - this.resolvedCount;
  }

  applyFilter() {
    let baseTickets = [...this.tickets];

    // TEAM FILTER
    if (this.selectedTeam) {
      if (this.selectedTeam === 'unassigned') {
        baseTickets = baseTickets.filter(t => !t.teamId || t.teamId.trim() === '');
      } else {
        baseTickets = baseTickets.filter(t => t.teamId === this.selectedTeam);
      }
    }

    // MY TICKETS
    if (this.isMyTicketsActive && this.currentUserId) {
      baseTickets = baseTickets.filter(t =>
        Array.isArray(t.assignedTo)
          ? t.assignedTo.includes(this.currentUserId)
          : t.assignedTo === this.currentUserId
      );
    }

    // SOFTWARE
    if (this.selectedSoftware !== 'All') {
      baseTickets = baseTickets.filter(t =>
        t.software?.toLowerCase() === this.selectedSoftware.toLowerCase()
      );
    }

    // CATEGORY
    if (this.selectedCategory !== 'All') {
      baseTickets = baseTickets.filter(t =>
        Array.isArray(t.category) &&
        t.category.some((c: string) =>
          c.toLowerCase() === this.selectedCategory.toLowerCase()
        )
      );
    }

    // PRIORITY
    if (this.selectedPriority !== 'All') {
      baseTickets = baseTickets.filter(t =>
        t.priority?.toLowerCase() === this.selectedPriority.toLowerCase()
      );
    }

    // SEARCH
    const filter = this.filterText.trim().toLowerCase();
    if (filter) {
      baseTickets = baseTickets.filter(ticket =>
        Object.values(ticket).some(val =>
          (val ?? '').toString().toLowerCase().includes(filter)
        )
      );
    }

    this.filteredTickets = baseTickets;

    // Counts
    this.totalAllCount = this.tickets.filter(t => !t.isDeleted).length;
    // this.deletedCount = this.tickets.filter(t => t.isDeleted).length;
    this.myTicketsCount = this.tickets.filter(t => {
      const assignedTo = Array.isArray(t.assignedTo) ? t.assignedTo : [t.assignedTo];
      return assignedTo.includes(this.currentUserId) && t.status !== 'Resolved';
    }).length;

    // Rebuild active filter chips
    this.activeFilters = [];
    if (this.isMyTicketsActive) {
      this.activeFilters.push({ key: 'myTickets', label: 'My Tickets' });
    }
    if (this.selectedTeam) {
      const teamName = this.selectedTeam === 'unassigned'
        ? 'Unassigned'
        : (this.teams.find(t => t.docid === this.selectedTeam)?.teamname || this.selectedTeam);
      this.activeFilters.push({ key: 'team', label: `Team: ${teamName}` });
    }
    if (this.selectedPriority !== 'All') {
      this.activeFilters.push({ key: 'priority', label: `Priority: ${this.selectedPriority}` });
    }
    if (this.selectedCategory !== 'All') {
      this.activeFilters.push({ key: 'category', label: `Category: ${this.selectedCategory}` });
    }
    if (this.selectedSoftware !== 'All') {
      this.activeFilters.push({ key: 'software', label: `Software: ${this.selectedSoftware}` });
    }
    if (this.filterText.trim()) {
      this.activeFilters.push({ key: 'text', label: `"${this.filterText.trim()}"` });
    }
    this.allTicketsCount = this.filteredTickets.length;
    this.groupTicketsByStatus();
    this.updateCounts();
    this.updateIssueSummary();
  }

  removeFilter(key: string) {
    if (key === 'software')  this.selectedSoftware = 'All';
    if (key === 'category')  this.selectedCategory = 'All';
    if (key === 'priority')  this.selectedPriority = 'All';
    if (key === 'text')      this.filterText = '';
    if (key === 'myTickets') this.isMyTicketsActive = false;
    if (key === 'team')      this.selectedTeam = null;
    this.applyFilter();
  }

  clearAllFilters(): void {
    this.selectedPriority = 'All';
    this.selectedCategory = 'All';
    this.selectedSoftware = 'All';
    this.selectedTeam = null;
    this.isMyTicketsActive = false;
    this.filterText = '';
    this.applyFilter();
  }

  // Groups filtered tickets by their status
  groupTicketsByStatus() {
    const grouped: { [key: string]: any[] } = {};
    this.ticketStatuses.forEach(status => grouped[status] = []);
    this.filteredTickets.forEach(ticket => {
      const status = ticket.status || 'Opened';
      if (!grouped[status]) {
        grouped[status] = [];
      }
      grouped[status].push(ticket);
    });
    this.groupedTicketsByStatus = grouped;
  }

  get connectedDropLists(): string[] {
    return this.ticketStatuses.map(s => 'col-' + s.replace(/\s+/g, '-'));
  }

  async onTicketDrop(event: CdkDragDrop<any[]>, newStatus: string) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      return;
    }

    const ticket = event.previousContainer.data[event.previousIndex];
    transferArrayItem(
      event.previousContainer.data,
      event.container.data,
      event.previousIndex,
      event.currentIndex
    );

    const oldStatus = ticket.status;
    ticket.status = newStatus;

    // Remove this block from onTicketDrop:
    // const idx = this.tickets.findIndex(t => t.id === ticket.id);
    // if (idx !== -1) this.tickets[idx].status = newStatus;
    try {
      const ticketRef = doc(this.firestore, `tickets/${ticket.id}`);
      const updateData: any = { status: newStatus };
      if (oldStatus !== 'Resolved' && newStatus === 'Resolved') {
        updateData.resolvedAt = serverTimestamp();
      }
      await updateDoc(ticketRef, updateData);
      this.logStatusChange(ticket, oldStatus, newStatus);
    } catch (err) {
      console.error('Failed to update ticket status on drop:', err);
      ticket.status = oldStatus;
      this.groupTicketsByStatus();
    }
  }

  openAddTicketModal() {
    const dialogRef = this.dialog.open(AddTicketComponent, {
      data: { defaultReportedBy: this.userName },
      width: '500px',
    });
    dialogRef.afterClosed().subscribe(result => {
      console.log('Add Ticket dialog was closed');
    });
  }

  getUnassignedCount(): number {
    return this.tickets.filter(t => !t.isDeleted && (!t.teamId || t.teamId.trim() === '')).length;
  }

  deleteTicketById(ticketId: string) {
    const docRef = doc(this.firestore, 'tickets', ticketId);
    updateDoc(docRef, {
      isDeleted: true,
      deletedAt: serverTimestamp()
    }).then(() => {
      this.tickets = this.tickets.filter(t => t.id !== ticketId);
    });
  }

  openEditTicketModal(ticket: any) {
    // Always fetch the freshest copy from this.tickets by id
    const freshTicket = this.tickets.find(t => t.id === ticket.id) || ticket;
    const dialogRef = this.dialog.open(AddTicketComponent, {
      data: {
        defaultReportedBy: this.userName,
        editTicket: { ...freshTicket }
      },
      width: '500px',
    });
    dialogRef.afterClosed().subscribe((result: any) => {
      if (result?.action === 'delete') {
        this.deleteTicketById(result.ticketId);
      }
    });
  }

  openAddTeamModal() {
    const dialogRef = this.dialog.open(AddTeamComponent, {
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      console.log('Add Team dialog closed');

      if (result) {
        console.log('Team created successfully');
      }
    });
  }

  openManageStatusModal() {
    this.showManageStatusModal = true;
    this.newStatus = '';
    this.editingStatusIndex = null;
    this.editedStatusName = '';
  }

  closeManageStatusModal() {
    this.showManageStatusModal = false;
    this.editingStatusIndex = null;
    this.editedStatusName = '';
  }

  openManageCategoryModal() {
    this.showManageCategoryModal = true;
    this.newCategory = '';
    this.editingCategoryIndex = null;
    this.editedCategoryName = '';
  }

  closeManageCategoryModal() {
    this.showManageCategoryModal = false;
    this.editingCategoryIndex = null;
    this.editedCategoryName = '';
  }

  openManageSoftwareModal() {
    this.showManageSoftwareModal = true;
    this.newSoftware = '';
    this.editingSoftwareIndex = null;
    this.editedSoftwareName = '';
  }

  closeManageSoftwareModal() {
    this.showManageSoftwareModal = false;
    this.editingSoftwareIndex = null;
    this.editedSoftwareName = '';
  }

  async addNewStatus() {
    const trimmed = this.newStatus.trim();
    if (trimmed && !this.ticketStatuses.includes(trimmed)) {
      await addDoc(collection(this.firestore, 'ticket_statuses'), {
        name: trimmed,
        createdAt: serverTimestamp(),
        sequence: this.ticketStatuses.length
      });
      this.newStatus = '';
    }
  }

  filterByPriority(priority: string) {
    this.selectedPriority = this.selectedPriority === priority ? 'All' : priority;
    this.applyFilter();
  }

  filterByCategory(category: string) {
    this.selectedCategory = this.selectedCategory === category ? 'All' : category;
    this.applyFilter();
  }

  filterBySoftware(software: string) {
    this.selectedSoftware = this.selectedSoftware === software ? 'All' : software;
    this.applyFilter();
  }

  filterByTeam(teamId: string) {
    this.selectedTeam = this.selectedTeam === teamId ? null : teamId;
    this.applyFilter();
  }

  // filterByPriority(priority: string) {
  //   this.selectedPriority = priority;

  //   this.activeFilters = this.activeFilters.filter(f => f.key !== 'priority');
  //   this.activeFilters.push({ key: 'priority', label: `Priority: ${priority}` });

  //   this.applyFilter();
  // }

  // filterBySoftware(software: string) {
  //   this.selectedSoftware = software;

  //   this.activeFilters = this.activeFilters.filter(f => f.key !== 'software');
  //   this.activeFilters.push({ key: 'software', label: `Software: ${software}` });

  //   this.applyFilter();
  // }

  // filterByCategory(category: string) {
  //   this.selectedCategory = category;
  //   this.activeFilters = this.activeFilters.filter(f => f.key !== 'category');
  //   this.activeFilters.push({
  //     key: 'category',
  //     label: `Category: ${category}`
  //   });
  //   this.applyFilter();
  // }

  onPriorityClick(priority: string, event: MouseEvent): void {
    event.stopPropagation();
    this.filterByPriority(priority);
  }

  onCategoryClick(category: string, event: MouseEvent): void {
    event.stopPropagation();
    this.filterByCategory(category);
  }

  onSoftwareClick(software: string, event: MouseEvent): void {
    event.stopPropagation();
    this.filterBySoftware(software);
  }

  startEditingStatus(index: number) {
    this.editingStatusIndex = index;
    this.editedStatusName = this.ticketStatuses[index];
  }

  async saveEditedStatus() {
    if (
      this.editingStatusIndex !== null &&
      this.editedStatusName.trim() !== '' &&
      !this.ticketStatuses.includes(this.editedStatusName.trim())
    ) {
      const newStatus = this.editedStatusName.trim();
      const oldStatus = this.ticketStatuses[this.editingStatusIndex];
      const statusDocId = this.statusDocs[this.editingStatusIndex]?.id;
      if (statusDocId) {
        const statusDocRef = doc(this.firestore, `statuses/${statusDocId}`);
        await setDoc(statusDocRef, { name: newStatus }, { merge: true });
      }
      const updatePromises = this.tickets.filter(ticket => ticket.status === oldStatus)
        .map(ticket => {
          ticket.status = newStatus;
          const ticketDocRef = doc(this.firestore, `tickets/${ticket.id}`);
          return setDoc(ticketDocRef, ticket);
        });
      await Promise.all(updatePromises);
      this.editingStatusIndex = null;
      this.editedStatusName = '';
      this.applyFilter();
    }
  }

  cancelEditStatus() {
    this.editingStatusIndex = null;
    this.editedStatusName = '';
  }

  updateTotalOpenedCount(): void {
    let count = 0;
    for (const status in this.groupedTicketsByStatus) {
      console.log('Status:', status, 'Count:', this.groupedTicketsByStatus[status]?.length);
      if (status !== 'Resolved') {
        count += this.groupedTicketsByStatus[status]?.length || 0;
      }
    }
    this.totalOpenedCount = count;
  }

  handleStatusKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') this.saveEditedStatus();
    else if (event.key === 'Escape') this.cancelEditStatus();
  }

  async addNewCategory() {
    const trimmed = this.newCategory.trim();
    if (trimmed && !this.ticketCategories.includes(trimmed)) {
      await addDoc(collection(this.firestore, 'ticket_categories'), {
        name: trimmed,
        createdAt: serverTimestamp()
      });
      this.newCategory = '';
    }
  }

  startEditingCategory(index: number) {
    this.editingCategoryIndex = index;
    this.editedCategoryName = this.ticketCategories[index];
  }

  async saveEditedCategory() {
    if (
      this.editingCategoryIndex !== null &&
      this.editedCategoryName.trim() !== '' &&
      !this.ticketCategories.includes(this.editedCategoryName.trim())
    ) {
      const newCategory = this.editedCategoryName.trim();
      const oldCategory = this.ticketCategories[this.editingCategoryIndex];
      const categoryDocId = this.categoryDocs[this.editingCategoryIndex]?.id;
      if (categoryDocId) {
        const categoryDocRef = doc(this.firestore, `categories/${categoryDocId}`);
        await setDoc(categoryDocRef, { name: newCategory }, { merge: true });
      }
      const updatePromises = this.tickets.filter(ticket => ticket.category === oldCategory)
        .map(ticket => {
          ticket.category = newCategory;
          const ticketDocRef = doc(this.firestore, `tickets/${ticket.id}`);
          return setDoc(ticketDocRef, ticket);
        })
      await Promise.all(updatePromises);
      this.editingCategoryIndex = null;
      this.editedCategoryName = '';
    }
  }

  cancelEditCategory() {
    this.editingCategoryIndex = null;
    this.editedCategoryName = '';
  }

  canEditTicket(ticket: any): boolean {
    const reporterId = ticket.reportedBy?.id || ticket.reportedBy?.uid || ticket.reportedBy;
    const isReporter = reporterId === this.currentRoleId;

    const assignedTo = Array.isArray(ticket.assignedTo)
      ? ticket.assignedTo
      : [ticket.assignedTo];
    const isAssigned = assignedTo.includes(this.currentRoleId);

    return isReporter || isAssigned;
  }

  loadPriorityCounts() {
    const ticketsCollection = collection(this.firestore, 'tickets');
    const q = query(ticketsCollection);
    onSnapshot(q, (snapshot: any) => {
      let critical = 0;
      let urgent = 0;
      let important = 0;
      let nicetohave = 0;
      snapshot.docs.forEach((doc: any) => {
        const data = doc.data();
        if (data['isDeleted']) return;
        if (data['status'] !== 'Resolved') {
          if (data['priority'] === 'Critical') {
            critical++;
          }
          else if (data['priority'] === 'Urgent') {
            urgent++;
          }
          else if (data['priority'] === 'Important') {
            important++;
          }
          else if (data['priority'] === 'Nice to have') {
            nicetohave++;
          }
        }
      });
      this.criticalCount = critical;
      this.urgentCount = urgent;
      this.importantCount = important;
      this.nicetohaveCount = nicetohave;
    });
  }

  calculateResolvedTodayCount(tickets: any[]): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let count = 0;
    for (const ticket of tickets) {
      const resolvedAt = ticket.resolvedAt?.seconds ? new Date(ticket.resolvedAt.seconds * 1000) : null;
      if (
        ticket.status === 'Resolved' &&
        resolvedAt &&
        resolvedAt >= today
      ) {
        count++;
      }
    }
    this.resolvedTodayCount = count;
    console.log('Resolved Today Count:', this.resolvedTodayCount);
  }

  toggleEditCategory(category: string) {
    if (!Array.isArray(this.editableTicket.category)) {
      this.editableTicket.category = [];
    }
    const index = this.editableTicket.category.indexOf(category);
    if (index > -1) {
      this.editableTicket.category.splice(index, 1);
    }
    else {
      this.editableTicket.category.push(category);
    }
  }

  handleCategoryKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') this.saveEditedCategory();
    else if (event.key === 'Escape') this.cancelEditCategory();
  }

  async addNewSoftware() {
    const trimmed = this.newSoftware.trim();
    if (trimmed && !this.ticketSoftware.includes(trimmed)) {
      await addDoc(collection(this.firestore, 'softwares'), {
        createdAt: serverTimestamp(),
        name: trimmed,
      });
      this.newSoftware = '';
    }
  }

  startEditingSoftware(index: number) {
    this.editingSoftwareIndex = index;
    this.editedSoftwareName = this.ticketSoftware[index];
  }

  async saveEditedSoftware() {
    if (
      this.editingSoftwareIndex !== null &&
      this.editedSoftwareName.trim() !== '' &&
      !this.ticketSoftware.includes(this.editedSoftwareName.trim())
    ) {
      const newName = this.editedSoftwareName.trim();
      const oldName = this.ticketSoftware[this.editingSoftwareIndex];
      const docId = this.softwareDocs[this.editingSoftwareIndex]?.id;
      if (docId) {
        const docRef = doc(this.firestore, `softwares/${docId}`);
        await setDoc(docRef, { name: newName }, { merge: true });
      }
      const updatePromises = this.tickets.filter(ticket => ticket.software === oldName)
        .map(ticket => {
          ticket.software = newName;
          const ticketDocRef = doc(this.firestore, `tickets/${ticket.id}`);
          return setDoc(ticketDocRef, ticket);
        });
      await Promise.all(updatePromises);
      this.editingSoftwareIndex = null;
      this.editedSoftwareName = '';
    }
  }

  cancelEditSoftware() {
    this.editingSoftwareIndex = null;
    this.editedSoftwareName = '';
  }

  handleSoftwareKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') this.saveEditedSoftware();
    else if (event.key === 'Escape') this.cancelEditSoftware();
  }

  isEditing(ticket: any): boolean {
    return this.editableTicket && this.editableTicket.id === ticket.id;
  }

  private async logStatusChange(ticket: any, oldStatus: string, newStatus: string) {
    try {
      const logsCollection = collection(this.firestore, 'ticketLogs');
      await addDoc(logsCollection, {
        ticketId: ticket.id,
        oldStatus,
        newStatus,
        changedBy: this.currentRoleId || 'Unknown',
        ticketDetails: ticket,
        changedAt: serverTimestamp()
      });
    }
    catch (err) {
      console.error('Failed to log ticket status change:', err);
    }
  }

  async saveTicket(originalTicket: any) {
    if (!this.editableTicket) return;
    const oldStatus = originalTicket.status;
    const newStatus = this.editableTicket.status;
    let assignedTo = this.editableTicket.assignedTo;
    if (!Array.isArray(assignedTo)) {
      assignedTo = assignedTo ? [assignedTo] : [];
    }
    const reportedBy = typeof this.editableTicket.reportedBy === 'string'
      ? this.editableTicket.reportedBy
      : this.editableTicket.reportedBy?.id || '';

    const updatedData = {
      ...this.editableTicket,
      assignedTo,
      reportedBy,
    };

    if (oldStatus !== 'Resolved' && newStatus === 'Resolved') {
      updatedData.resolvedAt = serverTimestamp();
    }
    const index = this.tickets.findIndex(t => t.id === originalTicket.id);
    if (index !== -1) {
      this.tickets[index] = { ...this.tickets[index], ...updatedData };
    }
    this.applyFilter();
    this.editableTicket = null;
    const ticketDocRef = doc(this.firestore, `tickets/${originalTicket.id}`);
    await setDoc(ticketDocRef, updatedData, { merge: true });
    if (oldStatus !== newStatus) {
      this.logStatusChange({ ...originalTicket, ...updatedData }, oldStatus, newStatus);
    }
  }

  async fetchStatusLogs(ticketId: string): Promise<any[]> {
    try {
      console.log('Ticket ID:', ticketId);

      const logsCollection = collection(this.firestore, 'ticketLogs');
      const q = query(
        logsCollection,
        where('ticketId', '==', ticketId)
      );

      const snapshot = await getDocs(q);
      console.log('Snapshot size:', snapshot.size);
      console.log('Snapshot empty?:', snapshot.empty);

      const logs: any[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        console.log('Found log document:', doc.id, data);
        logs.push({
          id: doc.id,
          oldStatus: data['oldStatus'],
          newStatus: data['newStatus'],
          changedBy: data['changedBy'],
          changedAt: data['changedAt']
        });
      });

      const sortedLogs = logs.sort((a, b) => {
        const aTime = a.changedAt?.seconds || 0;
        const bTime = b.changedAt?.seconds || 0;
        return bTime - aTime;
      });

      console.log('Total logs returned:', sortedLogs.length);
      console.log('Logs:', sortedLogs);

      return sortedLogs;
    } catch (err) {
      console.error('Failed to fetch status logs - ERROR:', err);
      return [];
    }
  }

  async openViewDialog(ticket: any) {
    const statusLogs = await this.fetchStatusLogs(ticket.id);
    const dialogRef = this.dialog.open(TicketViewDialogComponent, {
      data: {
        ticket: ticket,
        userMap: this.userMap,
        statusLogs: statusLogs
      },
      width: '800px',
      minHeight: '800px',
      height: 'auto',
    });

    dialogRef.afterClosed().subscribe(result => {
      console.log('View dialog was closed');
    });
  }

  updateIssueSummary() {
    const normalize = (val: string) => (val || '').trim().toLowerCase();
    const activeTickets = this.filteredTickets.filter(
      t => normalize(t.status) !== 'resolved'
    );

    const flattenCategories = activeTickets.flatMap(t => t.category || []);
    this.bugCount = flattenCategories.filter(c => normalize(c) === 'bug').length;
    this.featureCount = flattenCategories.filter(c => normalize(c) === 'feature request').length;
    this.loopholeCount = flattenCategories.filter(c => normalize(c) === 'loophole').length;
    this.omissionCount = flattenCategories.filter(c => normalize(c) === 'omission').length;
    this.uxEnhancementCount = flattenCategories.filter(c => normalize(c) === 'ux enhancement').length;
    this.featureTestingCount = flattenCategories.filter(c => normalize(c) === 'feature testing').length;
    this.operatorErrorCount = flattenCategories.filter(c => normalize(c) === 'operator error').length;

    this.totalIssues = this.filteredTickets.length;
    this.resolvedCount = this.filteredTickets.filter(t => t.status === 'Resolved').length;
    this.pendingCount = this.totalIssues - this.resolvedCount;
    const grouped = new Map<string, { total: number; pending: number; resolved: number }>();

    for (const t of this.filteredTickets) {
      const sw = t.software || 'Others';

      if (!grouped.has(sw)) {
        grouped.set(sw, { total: 0, pending: 0, resolved: 0 });
      }

      const entry = grouped.get(sw)!;
      entry.total++;
      if (t.status === 'Resolved') {
        entry.resolved++;
      } else {
        entry.pending++;
      }
    }

    this.softwareStats = Array.from(grouped.entries()).map(([name, stats]) => ({
      name,
      ...stats,
    }));
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Opened': return '#F8B878';
      case 'In Testing': return '#729dcb';
      case 'In Development': return '#3CB371';
      case 'Resolved': return '#66CDAA';
      case 'Rework': return '#F08080';
      default: return '#E0E0E0';
    }
  }

  getTicketCount(status: string): number {
    return this.tickets.filter(ticket => ticket.status === status).length;
  }

  deleteTicket(ticket: any) {
    if (!ticket.id) {
      alert('Cannot delete: ticket ID is missing.');
      return;
    }
    const reporterId = ticket.reportedBy?.id || ticket.reportedBy?.uid || ticket.reportedBy;
    if (reporterId !== this.currentRoleId && !this.isAdmin) {
      alert('You can only delete tickets you reported.');
      return;
    }
    const confirmed = confirm('Are you sure you want to delete this ticket?');
    if (!confirmed) return;
    const docRef = doc(this.firestore, 'tickets', ticket.id);
    updateDoc(docRef, {
      isDeleted: true,
      deletedAt: serverTimestamp()
    }).then(() => {
      this.tickets = this.tickets.filter(t => t.id !== ticket.id);
      this.applyFilter();
    }).catch(error => {
      console.error('Error deleting ticket:', error);
    });
  }

  isExpanded(ticketId: string): boolean {
    return this.expandedTicketIds.has(ticketId);
  }

  //toggles the expansion state of a ticket
  toggleExpanded(ticketId: string) {
    if (this.expandedTicketIds.has(ticketId)) {
      this.expandedTicketIds.delete(ticketId);
    }
    else {
      this.expandedTicketIds.add(ticketId);
    }
  }

  toggleLogoutMenu(event: MouseEvent) {
    event.stopPropagation();
    this.showLogout = !this.showLogout;
  }
  @HostListener('document:click', ['$event'])
  handleDocumentClick(event: MouseEvent) {
    this.showLogout = false;
    const target = event.target as HTMLElement;
  }

  isImage(url: string): boolean {
    return /\.(jpg|jpeg|png)(\?|$)/i.test(url);
  }

  isVideo(url: string): boolean {
    return /\.mp4(\?|$)/i.test(url);
  }

  // getAssignedUserNames(assignedToIds: string[] | string): string {
  //   if (!assignedToIds)
  //     return 'Unassigned';
  //   const ids = Array.isArray(assignedToIds) ? assignedToIds : [assignedToIds];
  //   if (ids.length === 0)
  //     return 'Unassigned';
  //   const names = ids
  //     .map(id => this.userMap.get(id))
  //     .filter(name => name)
  //     .join(', ');
  //   return names || 'Unassigned';
  // }

  filterAssignedToEditUsers() {
    if (!this.assignedToEditSearchText) {
      this.filteredAssignedToEditUsers = this.allUsers;
    } else {
      this.filteredAssignedToEditUsers = this.allUsers.filter(user =>
        user.name.toLowerCase().includes(this.assignedToEditSearchText.toLowerCase()) &&
        !this.editableTicket.assignedTo.includes(user.id)
      );
    }
  }

  onAssignedToEditSelected(event: any) {
    const user = event.option.value;
    if (!this.editableTicket.assignedTo.includes(user.id)) {
      this.editableTicket.assignedTo.push(user.id);
    }
    this.assignedToEditSearchText = '';
  }


  removeAssignedEditUser(profileId: string) {
    this.editableTicket.assignedTo =
      this.editableTicket.assignedTo.filter((id: string) => id !== profileId);
  }


  getUserNameById(profileId: string): string {
    const user = this.allUsers.find(u => u.id === profileId);
    return user ? user.name : profileId;
  }

  displayAssignedEditUsers = (): string => {
    return '';
  }

  startEditing(ticket: any) {
    this.editableTicket = {
      ...ticket,
      assignedTo: Array.isArray(ticket.assignedTo)
        ? [...ticket.assignedTo]
        : (ticket.assignedTo ? [ticket.assignedTo] : []),
      category: Array.isArray(ticket.category)
        ? [...ticket.category]
        : (ticket.category ? [ticket.category] : [])
    };

    this.assignedToEditSearchText = '';
    this.filteredAssignedToEditUsers = this.allUsers.filter((user: any) =>
      !this.editableTicket.assignedTo.includes(user.uid || user.id)
    );
    this.cdr.detectChanges();
  }

  cancelEdit() {
    this.editableTicket = null;
    this.assignedToEditSearchText = '';
    this.filteredAssignedToEditUsers = [];
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.ticketsSubscription?.unsubscribe();
    this.statusesSubscription?.unsubscribe();
    this.categoriesSubscription?.unsubscribe();
    this.softwareSubscription?.unsubscribe();
    this.usersSubscription?.unsubscribe();
  }
}
