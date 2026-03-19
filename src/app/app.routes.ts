import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { AddTicketComponent } from './components/add-ticket-dialog/add-ticket-dialog.component';
import { AuthGuard } from './services/auth.guard';
import { DashboardScreenComponent } from './components/dashboard-screen/dashboard-screen.component';


const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, },
  { path: 'dashboard',component: DashboardScreenComponent,canActivate: [AuthGuard] },
  { path: 'add-ticket', component: AddTicketComponent }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
